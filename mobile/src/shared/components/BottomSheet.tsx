import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

export type BottomSheetPosition =
  | 'collapsed'
  | 'preview'
  | 'expanded';

export type BottomSheetHeights = Record<
  BottomSheetPosition,
  number
>;

type Props = {
  position: BottomSheetPosition;
  heights: BottomSheetHeights;
  onPositionChange: (position: BottomSheetPosition) => void;
  children: ReactNode;
};

const POSITIONS: BottomSheetPosition[] = [
  'collapsed',
  'preview',
  'expanded',
];

const DRAG_THRESHOLD = 40;

function clamp(
  value: number,
  minimum: number,
  maximum: number
): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function getNextPosition(
  current: BottomSheetPosition,
  direction: number
): BottomSheetPosition {
  const index = POSITIONS.indexOf(current);

  return POSITIONS[
    clamp(index + direction, 0, POSITIONS.length - 1)
  ];
}

export function BottomSheet({
  position,
  heights,
  onPositionChange,
  children,
}: Props) {
  const {
    collapsed,
    preview,
    expanded,
  } = heights;

  const snapHeights = useMemo<BottomSheetHeights>(
    () => ({
      collapsed,
      preview,
      expanded,
    }),
    [collapsed, preview, expanded]
  );

  const targetHeight = snapHeights[position];

  const [animatedHeight] = useState(
    () => new Animated.Value(targetHeight)
  );

  useEffect(() => {
    const animation = Animated.timing(animatedHeight, {
      toValue: targetHeight,
      duration: 200,
      useNativeDriver: false,
    });

    animation.start();

    return () => animation.stop();
  }, [animatedHeight, targetHeight]);

  // Vlečenje ročice spreminja višino kartice.
  // Ob spustu se kartica ustavi v enem od treh stanj.
  const panResponder = useMemo(
    () => PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gesture) =>
        Math.abs(gesture.dy) > 5 &&
        Math.abs(gesture.dy) > Math.abs(gesture.dx),

      onPanResponderGrant: () => {
        animatedHeight.stopAnimation();
      },

      onPanResponderMove: (_, gesture) => {
        const height = clamp(
          targetHeight - gesture.dy,
          collapsed,
          expanded
        );

        animatedHeight.setValue(height);
      },

      onPanResponderRelease: (_, gesture) => {
        let nextPosition = position;

        if (gesture.dy < -DRAG_THRESHOLD) {
          nextPosition = getNextPosition(position, 1);
        } else if (gesture.dy > DRAG_THRESHOLD) {
          nextPosition = getNextPosition(position, -1);
        }

        if (nextPosition === position) {
          Animated.timing(animatedHeight, {
            toValue: targetHeight,
            duration: 200,
            useNativeDriver: false,
          }).start();
        } else {
          onPositionChange(nextPosition);
        }
      },

      onPanResponderTerminate: () => {
        Animated.timing(animatedHeight, {
          toValue: targetHeight,
          duration: 200,
          useNativeDriver: false,
        }).start();
      },
    }),
    [
      animatedHeight,
      collapsed,
      expanded,
      position,
      targetHeight,
      onPositionChange,
    ]
  );

  function handlePress() {
    const nextPosition = position === 'expanded'
      ? 'collapsed'
      : getNextPosition(position, 1);

    onPositionChange(nextPosition);
  }

  return (
    <Animated.View
      style={[
        styles.container,
        { height: animatedHeight },
      ]}
    >
      <View {...panResponder.panHandlers}>
        <Pressable
          style={styles.handleArea}
          accessibilityRole="button"
          accessibilityLabel="Spremeni velikost spodnje kartice"
          accessibilityState={{
            expanded: position !== 'collapsed',
          }}
          onPress={handlePress}
        >
          <View style={styles.handle} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.body}
        scrollEnabled={position !== 'collapsed'}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        {children}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },

  handleArea: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },

  handle: {
    width: 36,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.disabled,
  },

  body: {
    flex: 1,
    paddingHorizontal: spacing.sm,
  },
});

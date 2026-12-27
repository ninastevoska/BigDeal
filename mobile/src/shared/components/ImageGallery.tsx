import { useRef, useState, type ComponentRef } from 'react';

import {
    Image,
    ScrollView,
    StyleSheet,
    View,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
} from 'react-native';

import { AppIcon } from '@/shared/components/AppIcon';
import { IconButton } from '@/shared/components/IconButton';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';

type Props = {
    imageUrls: (string | null)[];
    title: string;
};


// Nadomestni prikaz manjkajoče fotografije.
function ImagePlaceholder() {
    return (
        <View
            style={styles.placeholder}
            testID="offer-details-placeholder"
        >
            <AppIcon
                name="image-off"
                size={40}
                color={colors.textSecondary}
            />
        </View>
    );
}


// Prikaz posamezne fotografije.
function GalleryImage({
    url,
    label,
}: {
    url: string;
    label: string;
}) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return <ImagePlaceholder />;
    }

    return (
        <Image
            source={{ uri: url }}
            style={styles.image}
            resizeMode="cover"
            accessibilityLabel={label}
            onError={() => setFailed(true)}
        />
    );
}


export function ImageGallery({
    imageUrls,
    title,
}: Props) {
    const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

    const [width, setWidth] = useState(0);
    const [activeIndex, setActiveIndex] = useState(0);

    const images = imageUrls.filter(
        (url): url is string => Boolean(url)
    );

    const hasMultipleImages = images.length > 1;

    function goToImage(index: number) {
        if (index < 0 || index >= images.length) {
            return;
        }

        scrollRef.current?.scrollTo({
            x: width * index,
            animated: true,
        });

        setActiveIndex(index);
    }

    function handleScroll(
        event: NativeSyntheticEvent<NativeScrollEvent>
    ) {
        if (width === 0) return;

        const offset = event.nativeEvent.contentOffset.x;

        const index = Math.max(
            0,
            Math.min(
                images.length - 1,
                Math.round(offset / width)
            )
        );

        setActiveIndex(index);
    }

    return (
        <View style={styles.container}>
            <View
                style={styles.gallery}
                onLayout={event =>
                    setWidth(event.nativeEvent.layout.width)
                }
            >
                {images.length === 0 ? (
                    <ImagePlaceholder />
                ) : images.length === 1 || width === 0 ? (
                    <GalleryImage
                        key={images[0]}
                        url={images[0]}
                        label={`${title}, fotografija 1`}
                    />
                ) : (
                    <ScrollView
                        ref={scrollRef}
                        horizontal
                        pagingEnabled
                        scrollEnabled={hasMultipleImages}
                        showsHorizontalScrollIndicator={false}
                        onScroll={handleScroll}
                        scrollEventThrottle={16}
                    >
                        {images.map((url, index) => (
                            <View
                                key={`${url}-${index}`}
                                style={{
                                    width,
                                    aspectRatio: 16 / 10,
                                }}
                            >
                                <GalleryImage
                                    url={url}
                                    label={
                                        `${title}, fotografija ${index + 1}`
                                    }
                                />
                            </View>
                        ))}
                    </ScrollView>
                )}

                {hasMultipleImages && width > 0 && (
                    <View
                        style={styles.arrows}
                        pointerEvents="box-none"
                    >
                        <IconButton
                            icon="chevron-left"
                            accessibilityLabel="Prejšnja fotografija"
                            onPress={() => goToImage(activeIndex - 1)}
                            disabled={activeIndex === 0}
                            style={styles.arrowButton}
                        />

                        <IconButton
                            icon="chevron-right"
                            accessibilityLabel="Naslednja fotografija"
                            onPress={() => goToImage(activeIndex + 1)}
                            disabled={activeIndex === images.length - 1}
                            style={styles.arrowButton}
                        />
                    </View>
                )}
            </View>

            {hasMultipleImages && (
                <View style={styles.indicators}>
                    {images.map((_, index) => (
                        <View
                            key={index}
                            style={[
                                styles.dot,
                                index === activeIndex &&
                                styles.activeDot,
                            ]}
                        />
                    ))}
                </View>
            )}
        </View>
    );
}


const styles = StyleSheet.create({
    container: {
        width: '100%',
        maxWidth: 600,
        alignSelf: 'center',
        gap: spacing.sm,
    },

    gallery: {
        width: '100%',
        aspectRatio: 16 / 10,
        borderRadius: radius.lg,
        overflow: 'hidden',
        backgroundColor: colors.surfaceSecondary,
    },

    image: {
        width: '100%',
        height: '100%',
    },

    placeholder: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surfaceSecondary,
    },

    arrows: {
        position: 'absolute',
        left: spacing.sm,
        right: spacing.sm,
        top: 0,
        bottom: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },

    arrowButton: {
        width: 44,
        height: 44,
        borderRadius: radius.full,
    },

    indicators: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: spacing.sm,
    },

    dot: {
        width: 7,
        height: 7,
        borderRadius: radius.full,
        backgroundColor: colors.disabled,
    },

    activeDot: {
        width: 18,
        backgroundColor: colors.primary,
    },
});
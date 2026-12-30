import { jest } from '@jest/globals';

// Pomožna funkcija za teste repozitorijev: posnema verižne klice
// supabase.from(...).select(...).eq(...), insert(...), update(...) in delete() ter vrne
// vnaprej določen rezultat.
type MockFn = ReturnType<typeof jest.fn>;

export type MockResult = {
  data: unknown;
  error: unknown;
};

export type QueryBuilderMock = {
  select: MockFn;
  eq: MockFn;
  order: MockFn;
  insert: MockFn;
  update: MockFn;
  delete: MockFn;
  maybeSingle: MockFn;
  then: (
    onFulfilled: (value: MockResult) => unknown,
    onRejected?: (reason: unknown) => unknown
  ) => Promise<unknown>;
};

export function createQueryBuilder(result: MockResult): QueryBuilderMock {
  const builder = {} as QueryBuilderMock;

  builder.select = jest.fn(() => builder);
  builder.eq = jest.fn(() => builder);
  builder.order = jest.fn(() => builder);
  builder.insert = jest.fn(() => builder);
  builder.update = jest.fn(() => builder);
  builder.delete = jest.fn(() => builder);
  builder.maybeSingle = jest.fn(() => Promise.resolve(result));
  // Poizvedbo brez maybeSingle() Supabase izvede ob await.
  builder.then = (onFulfilled, onRejected) =>
    Promise.resolve(result).then(onFulfilled, onRejected);

  return builder;
}

export type SupabaseMock = {
  rpc: MockFn;
  from: MockFn;
  storage: {
    from: MockFn;
  };
  auth: {
    getUser: MockFn;
    getSession: MockFn;
    onAuthStateChange: MockFn;
    signInWithPassword: MockFn;
    signOut: MockFn;
    signUp: MockFn;
    verifyOtp: MockFn;
    resend: MockFn;
    resetPasswordForEmail: MockFn;
    updateUser: MockFn;
    signInWithOAuth: MockFn;
    exchangeCodeForSession: MockFn;
  };
};

// Celoten lažni odjemalec za jest.mock('@/data/supabase/client', ...).
export function createSupabaseMock(): SupabaseMock {
  return {
    rpc: jest.fn(),
    from: jest.fn(),
    storage: { from: jest.fn() },
    auth: {
      getUser: jest.fn(),
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(),
      signInWithPassword: jest.fn(),
      signOut: jest.fn(),
      signUp: jest.fn(),
      verifyOtp: jest.fn(),
      resend: jest.fn(),
      resetPasswordForEmail: jest.fn(),
      updateUser: jest.fn(),
      signInWithOAuth: jest.fn(),
      exchangeCodeForSession: jest.fn(),
    },
  };
}
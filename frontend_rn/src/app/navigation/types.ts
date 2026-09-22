export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: { email?: string } | undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Notifications: undefined;
};

/** Flat list every `route.name` used across the app must belong to — kept in sync with
 * `AuthStackParamList`/`MainTabParamList` so `NotificationsPanel`'s `onNavigate({name,params})`
 * (defined against a plain string in the notifications feature, which has no navigation
 * dependency) can be routed here without a circular import. */
export type RootRoute = { name: string; params?: Record<string, unknown> };

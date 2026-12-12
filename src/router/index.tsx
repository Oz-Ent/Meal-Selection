import { lazy, type ReactNode } from 'react';
import { createBrowserRouter, Outlet } from 'react-router-dom';
import MasterLayout from '../layouts/MasterLayout/MasterLayout';
import NotFoundPage from '../pages/NotFound/NotFound';
import Welcome from '../pages/Auth/Welcome';
import Login from '../pages/Auth/Login/Login';
import { UserActivities } from '../pages/User/Activities';
import { ProtectedRoute } from '../pages/Auth/ProtectedRoutes/ProtectedRoute';
import { AdminProtectedRoute } from '../pages/Auth/ProtectedRoutes/AdminProtectedRoute/AdminProtectedRoute';
import { RouteProtector } from '../pages/Auth/ProtectedRoutes/RouteProtector';
import { Role } from '../utils/Enums/Roles';
import { ActivitiesRedirect } from '../pages/Auth/ProtectedRoutes/ActivitiesRedirect/ActivitiesRedirect';
import { globalActiveDayIndex } from '../utils/dateHelpers';
import { RouteSuspense } from './RouteSuspense';

const withSuspense = (element: ReactNode) => <RouteSuspense>{element}</RouteSuspense>;

type LazyComponent = Parameters<typeof lazy>[0] extends () => Promise<{ default: infer C }>
  ? C
  : never;

function lazyNamed<
  TKey extends string,
  TComponent extends LazyComponent,
>(loader: () => Promise<{ [K in TKey]: TComponent }>, key: TKey) {
  return lazy(async () => ({ default: (await loader())[key] }));
}

const SelectMealPage = lazy(() => import('../pages/SelectMeal/SelectMeal'));
const Activities = lazyNamed(() => import('../pages/Admin/Activities'), 'Activities');
const Menu = lazyNamed(() => import('../pages/Admin/Menu/Menu'), 'Menu');
const AddMenu = lazyNamed(() => import('../pages/Admin/Menu/AddMenu'), 'AddMenu');
const EditMenu = lazyNamed(() => import('../pages/Admin/Menu/EditMenu'), 'EditMenu');
const Meal = lazyNamed(() => import('../pages/Admin/Meal/Meal'), 'Meal');
const EditMeal = lazyNamed(() => import('../pages/Admin/Meal/EditMeal'), 'EditMeal');
const Signup = lazy(() => import('../pages/Auth/Signup/Signup'));
const ForgotPassword = lazyNamed(() => import('../pages/Auth/ForgotPassword/ForgotPassword'), 'ForgotPassword');
const ResetEmail = lazyNamed(() => import('../pages/Auth/ForgotPassword/ResetEmail/ResetEmail'), 'ResetEmail');
const OtpVerification = lazyNamed(() => import('../pages/Auth/ForgotPassword/OtpVerification/OtpVerification'), 'OtpVerification');
const ResetPassword = lazyNamed(() => import('../pages/Auth/ForgotPassword/ResetPassword/ResetPassword'), 'ResetPassword');
const ResetSuccess = lazyNamed(() => import('../pages/Auth/ForgotPassword/ResetSuccess/ResetSuccess'), 'ResetSuccess');
const SelectionActivity = lazyNamed(() => import('../pages/Admin/SelectionActivity/SelectionActivity'), 'SelectionActivity');
const PresetMeals = lazyNamed(() => import('../pages/Preset/PresetMeals'), 'PresetMeals');
const PresetBuilder = lazyNamed(() => import('../pages/Preset/PresetBuilder'), 'PresetBuilder');
const PresetDetail = lazyNamed(() => import('../pages/Preset/PresetDetail'), 'PresetDetail');
const MarkHolidays = lazyNamed(() => import('../pages/Admin/Holidays/MarkHolidays'), 'MarkHolidays');
const SelectionStatus = lazyNamed(() => import('../pages/Admin/SelectionStatus/SelectionStatus'), 'SelectionStatus');
const ManageSelectionsPage = lazyNamed(() => import('../pages/Admin/SelectionStatus/ManageSelectionsPage'), 'ManageSelectionsPage');
const UserManagement = lazyNamed(() => import('../pages/Admin/UserManagement/UserManagement'), 'UserManagement');
const Budgets = lazyNamed(() => import('../pages/Admin/Budgets/Budgets'), 'Budgets');
const Analytics = lazyNamed(() => import('../pages/Admin/Analytics/Analytics'), 'Analytics');
const Account = lazyNamed(() => import('../pages/Account/Account'), 'Account');
const AccountLayout = lazyNamed(() => import('../pages/Account/AccountContext'), 'AccountLayout');
const History = lazyNamed(() => import('../pages/History/History'), 'History');
const Recaps = lazyNamed(() => import('../pages/Recaps/Recaps'), 'Recaps');
const RecapsHub = lazyNamed(() => import('../pages/Recaps/RecapsHub'), 'RecapsHub');
const AccountProfileCard = lazy(() => import('../pages/Account/components/AccountProfileCard'));
const AccountPreferencesCard = lazyNamed(() => import('../pages/Account/components/AccountPreferencesCard'), 'AccountPreferencesCard');
const AccountSecurityCard = lazyNamed(() => import('../pages/Account/components/AccountSecurityCard'), 'AccountSecurityCard');
const UserPreferencesCard = lazy(() => import('../pages/Account/components/UserPreferencesCard'));

const defaultStartingIndex = globalActiveDayIndex >= 0 ? globalActiveDayIndex : undefined;

export const routes = [
  {
    path: '/welcome',
    element: <Welcome />,
  },
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/signup',
    element: withSuspense(<Signup />),
  },
  {
    path: '/forgot-password',
    element: withSuspense(<ForgotPassword />),
  },
  {
    path: '/forgot-password/email',
    element: withSuspense(<ResetEmail />),
  },
  {
    path: '/forgot-password/otp',
    element: withSuspense(<OtpVerification />),
  },
  {
    path: '/forgot-password/reset',
    element: withSuspense(<ResetPassword />),
  },
  {
    path: '/forgot-password/success',
    element: withSuspense(<ResetSuccess />),
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <RouteSuspense>
          <MasterLayout />
        </RouteSuspense>
      </ProtectedRoute>
    ),
    errorElement: <NotFoundPage />,
    children: [
      {
        index: true,
        element: <ActivitiesRedirect />,
      },
      {
        path: 'activities',
        element: <UserActivities />,
      },
      {
        path: 'recaps',
        element: <Recaps />,
      },
      {
        path: 'recaps/:year',
        element: <Recaps />,
      },
      {
        path: 'history',
        element: <History />,
      },
      {
        path: 'select-meal',
        element: <SelectMealPage />,
      },
      {
        path: 'preset-meals',
        element: <PresetMeals />,
      },
      {
        path: 'preset-meals/create/:menuId',
        element: <PresetBuilder />,
      },
      {
        path: 'preset-meals/:presetId',
        element: <PresetDetail />,
      },
      {
        path: 'account',
        element: <AccountLayout />,
        children: [
          {
            index: true,
            element: <Account />,
          },
          {
            path: 'profile',
            element: <AccountProfileCard />,
          },
          {
            path: 'dietary-preferences',
            element: <AccountPreferencesCard />,
          },
          {
            path: 'account-settings',
            element: <AccountSecurityCard />,
          },
          {
            path: 'settings',
            element: <UserPreferencesCard />,
          },
          {
            path: 'recaps',
            element: <RecapsHub />,
          },
          {
            path: 'recaps/:year',
            element: <Recaps backUrl="/account/recaps" />,
          },
        ],
      },
      {
        element: (
          <AdminProtectedRoute>
            <Outlet />
          </AdminProtectedRoute>
        ),
        children: [
          {
            path: 'admin/activities',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr, Role.manager, Role.worker]}>
                <Activities />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/menu',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr, Role.worker]}>
                <Menu />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/menu/add-menu/:menuName',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr, Role.worker]}>
                <AddMenu />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/menu/edit/:menuId',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr, Role.worker]}>
                <EditMenu />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/meal',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr, Role.worker]}>
                <Meal />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/meal/edit/:cardId',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr, Role.worker]}>
                <EditMeal />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/selection-activity',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr, Role.worker]}>
                <SelectionActivity startingIndex={defaultStartingIndex} />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/holidays',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr]}>
                <MarkHolidays />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/selection-status',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr, Role.manager]}>
                <SelectionStatus />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/manage-selections',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr]}>
                <ManageSelectionsPage />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/user-management',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr, Role.manager]}>
                <UserManagement />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/budgets',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.manager]}>
                <Budgets />
              </RouteProtector>
            ),
          },
          {
            path: 'admin/analytics',
            element: (
              <RouteProtector allowedRoles={[Role.admin, Role.hr, Role.manager]}>
                <Analytics />
              </RouteProtector>
            ),
          },
        ],
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
];

const router = createBrowserRouter(routes);

export default router;

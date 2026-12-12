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

const SelectMealPage = lazy(() => import('../pages/SelectMeal/SelectMeal'));
const Activities = lazy(() => import('../pages/Admin/Activities').then((m) => ({ default: m.Activities })));
const Menu = lazy(() => import('../pages/Admin/Menu/Menu').then((m) => ({ default: m.Menu })));
const AddMenu = lazy(() => import('../pages/Admin/Menu/AddMenu').then((m) => ({ default: m.AddMenu })));
const EditMenu = lazy(() => import('../pages/Admin/Menu/EditMenu').then((m) => ({ default: m.EditMenu })));
const Meal = lazy(() => import('../pages/Admin/Meal/Meal').then((m) => ({ default: m.Meal })));
const EditMeal = lazy(() => import('../pages/Admin/Meal/EditMeal').then((m) => ({ default: m.EditMeal })));
const Signup = lazy(() => import('../pages/Auth/Signup/Signup'));
const ForgotPassword = lazy(() => import('../pages/Auth/ForgotPassword/ForgotPassword').then((m) => ({ default: m.ForgotPassword })));
const ResetEmail = lazy(() => import('../pages/Auth/ForgotPassword/ResetEmail/ResetEmail').then((m) => ({ default: m.ResetEmail })));
const OtpVerification = lazy(() => import('../pages/Auth/ForgotPassword/OtpVerification/OtpVerification').then((m) => ({ default: m.OtpVerification })));
const ResetPassword = lazy(() => import('../pages/Auth/ForgotPassword/ResetPassword/ResetPassword').then((m) => ({ default: m.ResetPassword })));
const ResetSuccess = lazy(() => import('../pages/Auth/ForgotPassword/ResetSuccess/ResetSuccess').then((m) => ({ default: m.ResetSuccess })));
const SelectionActivity = lazy(() => import('../pages/Admin/SelectionActivity/SelectionActivity').then((m) => ({ default: m.SelectionActivity })));
const PresetMeals = lazy(() => import('../pages/Preset/PresetMeals').then((m) => ({ default: m.PresetMeals })));
const PresetBuilder = lazy(() => import('../pages/Preset/PresetBuilder').then((m) => ({ default: m.PresetBuilder })));
const PresetDetail = lazy(() => import('../pages/Preset/PresetDetail').then((m) => ({ default: m.PresetDetail })));
const MarkHolidays = lazy(() => import('../pages/Admin/Holidays/MarkHolidays').then((m) => ({ default: m.MarkHolidays })));
const SelectionStatus = lazy(() => import('../pages/Admin/SelectionStatus/SelectionStatus').then((m) => ({ default: m.SelectionStatus })));
const ManageSelectionsPage = lazy(() => import('../pages/Admin/SelectionStatus/ManageSelectionsPage').then((m) => ({ default: m.ManageSelectionsPage })));
const UserManagement = lazy(() => import('../pages/Admin/UserManagement/UserManagement').then((m) => ({ default: m.UserManagement })));
const Budgets = lazy(() => import('../pages/Admin/Budgets/Budgets').then((m) => ({ default: m.Budgets })));
const Analytics = lazy(() => import('../pages/Admin/Analytics/Analytics').then((m) => ({ default: m.Analytics })));
const Account = lazy(() => import('../pages/Account/Account').then((m) => ({ default: m.Account })));
const AccountLayout = lazy(() => import('../pages/Account/AccountContext').then((m) => ({ default: m.AccountLayout })));
const History = lazy(() => import('../pages/History/History').then((m) => ({ default: m.History })));
const Recaps = lazy(() => import('../pages/Recaps/Recaps').then((m) => ({ default: m.Recaps })));
const RecapsHub = lazy(() => import('../pages/Recaps/RecapsHub').then((m) => ({ default: m.RecapsHub })));
const AccountProfileCard = lazy(() => import('../pages/Account/components/AccountProfileCard'));
const AccountPreferencesCard = lazy(() => import('../pages/Account/components/AccountPreferencesCard').then((m) => ({ default: m.AccountPreferencesCard })));
const AccountSecurityCard = lazy(() => import('../pages/Account/components/AccountSecurityCard').then((m) => ({ default: m.AccountSecurityCard })));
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

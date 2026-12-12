import { createBrowserRouter, Outlet } from 'react-router-dom';
import MasterLayout from '../layouts/MasterLayout/MasterLayout';
import NotFoundPage from '../pages/NotFound/NotFound';
import Welcome from '../pages/Auth/Welcome';
import Login from '../pages/Auth/Login/Login';
import SelectMealPage from '../pages/SelectMeal/SelectMeal';
import { Activities } from '../pages/Admin/Activities';
import { UserActivities } from '../pages/User/Activities';
import { Menu } from '../pages/Admin/Menu/Menu';
import { AddMenu } from '../pages/Admin/Menu/AddMenu';
import { EditMenu } from '../pages/Admin/Menu/EditMenu';
import { Meal } from '../pages/Admin/Meal/Meal';
import { EditMeal } from '../pages/Admin/Meal/EditMeal';
import { ProtectedRoute } from '../pages/Auth/ProtectedRoutes/ProtectedRoute';
import Signup from '../pages/Auth/Signup/Signup';
import { ForgotPassword } from '../pages/Auth/ForgotPassword/ForgotPassword';
import { ResetEmail } from '../pages/Auth/ForgotPassword/ResetEmail/ResetEmail';
import { OtpVerification } from '../pages/Auth/ForgotPassword/OtpVerification/OtpVerification';
import { ResetPassword } from '../pages/Auth/ForgotPassword/ResetPassword/ResetPassword';
import { ResetSuccess } from '../pages/Auth/ForgotPassword/ResetSuccess/ResetSuccess';
import { AdminProtectedRoute } from '../pages/Auth/ProtectedRoutes/AdminProtectedRoute/AdminProtectedRoute';
import { RouteProtector } from '../pages/Auth/ProtectedRoutes/RouteProtector';
import { Role } from '../utils/Enums/Roles';
import { ActivitiesRedirect } from '../pages/Auth/ProtectedRoutes/ActivitiesRedirect/ActivitiesRedirect';
import { SelectionActivity } from '../pages/Admin/SelectionActivity/SelectionActivity';
import { PresetMeals } from '../pages/Preset/PresetMeals';
import { PresetBuilder } from '../pages/Preset/PresetBuilder';
import { PresetDetail } from '../pages/Preset/PresetDetail';
import { MarkHolidays } from '../pages/Admin/Holidays/MarkHolidays';
import { SelectionStatus } from '../pages/Admin/SelectionStatus/SelectionStatus';
import { ManageSelectionsPage } from '../pages/Admin/SelectionStatus/ManageSelectionsPage';
import { UserManagement } from '../pages/Admin/UserManagement/UserManagement';
import { Budgets } from '../pages/Admin/Budgets/Budgets';
import { Analytics } from '../pages/Admin/Analytics/Analytics';
import { Account } from '../pages/Account/Account';
import { AccountLayout } from '../pages/Account/AccountContext';
import { History } from '../pages/History/History';
import { Recaps } from '../pages/Recaps/Recaps';
import { RecapsHub } from '../pages/Recaps/RecapsHub';
import { globalActiveDayIndex } from '../utils/dateHelpers';
import AccountProfileCard from '../pages/Account/components/AccountProfileCard';
import { AccountPreferencesCard } from '../pages/Account/components/AccountPreferencesCard';
import { AccountSecurityCard } from '../pages/Account/components/AccountSecurityCard';
import UserPreferencesCard from '../pages/Account/components/UserPreferencesCard';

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
    element: <Signup />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPassword />,
  },
  {
    path: '/forgot-password/email',
    element: <ResetEmail />,
  },
  {
    path: '/forgot-password/otp',
    element: <OtpVerification />,
  },
  {
    path: '/forgot-password/reset',
    element: <ResetPassword />,
  },
  {
    path: '/forgot-password/success',
    element: <ResetSuccess />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MasterLayout />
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

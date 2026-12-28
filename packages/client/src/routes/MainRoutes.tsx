import { lazy } from 'react'

import MainLayout from '../layout/MainLayout'
import { Navigate } from 'react-router'

const Accounts = lazy(() => import('../pages/Accounts'))
const Budgets = lazy(() => import('../pages/Budgets'))
const Categories = lazy(() => import('../pages/Categories'))
const DashboardDefault = lazy(() => import('../pages/Dashboard'))
const Debts = lazy(() => import('../pages/Debts'))
const Loans = lazy(() => import('../pages/Loans'))
const LoanDetail = lazy(() => import('../pages/Loans/LoanDetail'))
const PensionPlans = lazy(() => import('../pages/PensionPlans'))
const PensionPlanDetail = lazy(() => import('../pages/PensionPlans/PensionPlanDetail'))
const Stocks = lazy(() => import('../pages/Stocks'))
const Transactions = lazy(() => import('../pages/Transactions'))
const Tickets = lazy(() => import('../pages/Tickets'))
const Year = lazy(() => import('../pages/Year'))
const Subscriptions = lazy(() => import('../pages/Subscriptions'))
const Supplies = lazy(() => import('../pages/Supplies'))
const SupplyDetail = lazy(() => import('../pages/SupplyDetail'))
const CompareTariffsPage = lazy(() => import('../pages/SupplyDetail/CompareTariffsPage'))
const Goals = lazy(() => import('../pages/Goals'))
const Trackings = lazy(() => import('../pages/Trackings'))
const TrackingDetail = lazy(() => import('../pages/TrackingDetail'))
const Yields = lazy(() => import('../pages/Yields'))
const Investments = lazy(() => import('../pages/Investments'))
const YieldDetail = lazy(() => import('../pages/YieldDetail'))
const CreditCards = lazy(() => import('../pages/CreditCards'))
const CreditCardDetail = lazy(() => import('../pages/CreditCards/CreditCardDetail'))
const Wealth = lazy(() => import('../pages/Wealth'))

const MainRoutes = {
  path: '/',
  element: <MainLayout />,
  children: [
    {
      path: '/',
      element: <Navigate to='/dashboard/default' />
    },
    {
      path: 'dashboard',
      children: [
        {
          path: 'default',
          element: <DashboardDefault />
        }
      ]
    },
    {
      path: 'cuentas',
      element: <Accounts />
    },
    {
      path: 'tarjetas',
      element: <CreditCards />
    },
    {
      path: 'tarjetas/:id',
      element: <CreditCardDetail />
    },

    {
      path: 'categorias',
      element: <Categories />
    },
    {
      path: 'movimientos',
      element: <Transactions />
    },
    {
      path: 'tickets',
      element: <Tickets />
    },
    {
      path: 'deudas',
      element: <Debts />
    },
    {
      path: 'anual/:year',
      element: <Year />
    },
    {
      path: 'presupuestos/:year/:month',
      element: <Budgets />
    },
    {
      path: 'pensiones',
      element: <PensionPlans />
    },
    {
      path: 'pensiones/:id',
      element: <PensionPlanDetail />
    },
    {
      path: 'inversiones',
      element: <Investments />
    },
    {
      path: 'patrimonio',
      element: <Wealth />
    },
    {
      path: 'acciones',
      element: <Stocks />
    },
    {
      path: 'prestamos',
      element: <Loans />
    },
    {
      path: 'prestamos/:id',
      element: <LoanDetail />
    },
    {
      path: 'suscripciones',
      element: <Subscriptions />
    },
    {
      path: 'suministros',
      element: <Supplies />
    },
    {
      path: 'suministros/:supplyId',
      element: <SupplyDetail />
    },
    {
      path: 'suministros/:supplyId/comparar',
      element: <CompareTariffsPage />
    },
    {
      path: 'metas',
      element: <Goals />
    },
    {
      path: 'seguimientos',
      element: <Trackings />
    },
    {
      path: 'seguimientos/:tagName/:year',
      element: <TrackingDetail />
    },
    {
      path: 'seguimientos/:tagName',
      element: <TrackingDetail />
    },
    {
      path: 'rendimientos',
      element: <Yields />
    },
    {
      path: 'rendimientos/:id',
      element: <YieldDetail />
    }
  ]
}

export default MainRoutes

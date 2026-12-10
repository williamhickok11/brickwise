import { createRouter, createWebHistory } from 'vue-router'
import PropertiesView from '../views/PropertiesView.vue'
import PropertyEditView from '../views/PropertyEditView.vue'
import DashboardView from '../views/DashboardView.vue'
import ResidencesView from '../views/ResidencesView.vue'
import LeaseBuilderView from '../views/LeaseBuilderView.vue'
import REPSView from '../views/REPSView.vue'
import QuickBooksSettingsView from '../views/QuickBooksSettingsView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/dashboard',
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: DashboardView,
    },
    {
      path: '/properties',
      name: 'properties',
      component: PropertiesView,
    },
    {
      path: '/properties/:id/edit',
      name: 'property-edit',
      component: PropertyEditView,
    },
    {
      path: '/residences',
      name: 'residences',
      component: ResidencesView,
    },
    {
      path: '/residences/lease-builder',
      name: 'lease-builder-new',
      component: LeaseBuilderView,
    },
    {
      path: '/residences/:id/lease-builder',
      name: 'lease-builder',
      component: LeaseBuilderView,
    },
    {
      path: '/reps',
      name: 'reps',
      component: REPSView,
    },
    {
      path: '/settings/quickbooks',
      name: 'quickbooks',
      component: QuickBooksSettingsView,
    },
    {
      path: '/reps-v2',
      redirect: { name: 'reps', query: { tab: 'capture' } },
    },
  ],
})

export default router

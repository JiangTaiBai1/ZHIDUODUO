import { createRouter, createWebHistory } from 'vue-router'

import Home from '../views/Home.vue'
import Second from '../views/second.vue'
import ThirdPageComponent from '../views/third.vue'

const routes = [
  { path: '/', component: Home },
  {
    path: '/second/:category/:subCategory',
    name: 'Second',
    component: Second
  },
  { path: '/third', component: () => import('../views/third.vue') },
  {
    path: '/fourth',
    name: 'Fourth',
    component: () => import('../views/fourth.vue')
  },
  {
    path: '/search',
    name: 'Search',
    component: () => import('../views/search.vue')
  },
  {
    path: '/plant/:id',
    name: 'plantDetail',
    component: ThirdPageComponent
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
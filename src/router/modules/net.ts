import { type RouteRecordRaw } from 'vue-router'
import { HomeGroup, type HomeRouteMeta } from '@/types/route'

const netRoutes: RouteRecordRaw[] = [
  {
    path: '/net-tools',
    name: 'net-tools',
    component: () => import('@/views/net/Tools.vue'),
    meta: {
      showOnHome: true,
      title: '网络工具',
      description: 'HTTP Ping、端口检测、DNS解析、网速测试',
      icon: 'M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0',
      color: 'indigo',
      group: HomeGroup.NETWORK_TOOLS,
    } as HomeRouteMeta,
  },
  {
    path: '/net-browser',
    name: 'net-browser',
    component: () => import('@/views/net/Browser.vue'),
    meta: {
      showOnHome: true,
      title: '浏览器信息',
      description: '检测浏览器详细信息，包括系统、硬件、网络等',
      icon: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
      color: 'gray',
      group: HomeGroup.NETWORK_TOOLS,
    } as HomeRouteMeta,
  },
  {
    path: '/net-websocket',
    name: 'net-websocket',
    component: () => import('@/views/net/Websocket.vue'),
    meta: {
      showOnHome: true,
      title: 'WebSocket 测试工具',
      description: '连接并测试 WebSocket 服务，支持发送和接收消息，查看连接状态和历史记录',
      icon: 'M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
      color: 'purple',
      group: HomeGroup.NETWORK_TOOLS,
    } as HomeRouteMeta,
  },
]

export default netRoutes

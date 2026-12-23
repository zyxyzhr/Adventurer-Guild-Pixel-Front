# 架构与运行边界

## 当前实现（已核实）

- 仓库默认分支：main。
- 当前已存在：MIT LICENSE。
- 初始化时未发现应用入口、package.json、锁文件、测试或 CI 配置。
- 因此尚无已实现技术栈；本文件以下内容属于候选方案，不代表已落地。

## 候选前端结构

建议先评估 TypeScript + React + Vite，以静态资源构建和移动端浏览器运行。技术选型待 D-002 批准。

| 模块 | 职责 | 数据边界 | 验证入口 |
| --- | --- | --- | --- |
| App/Shell | 页面路由、移动端布局和全局状态 | 页面级状态 | 页面流程测试 |
| Character | 角色创建、外观和资料 | 本地角色数据 | 创建/恢复测试 |
| World | 像素场景、角色移动和交互热点 | 场景状态 | 触控与碰撞测试 |
| Quest Board | 任务列表、详情、发布和接取 | 本地任务数据 | 状态流转测试 |
| Storage | 版本化本地持久化、默认数据和异常恢复 | localStorage/IndexedDB 待评估 | 刷新、损坏数据测试 |
| Analytics Adapter | 核心事件抽象 | 默认仅本地调试；远程统计需另行批准 | 事件触发测试 |

## 数据模型候选

- Character：id、nickname、appearance、createdAt。
- Quest：id、title、category、description、rewardLabel、publisherId、status、acceptedBy、createdAt。
- LocalProfile：character、publishedQuestIds、acceptedQuestIds、schemaVersion。

本地模拟数据不得被描述为真实多用户共享数据；报酬字段仅用于体验展示，不发生支付或资金流转。

## 移动端与性能约束

- 优先适配竖屏和单手触控，考虑 safe-area、软键盘和浏览器地址栏变化。
- 像素图形使用整数倍缩放，避免模糊；场景逻辑与渲染解耦。
- 控制首屏资源体积，优先使用少量原创精灵图/矢量像素素材。
- 键盘和触控输入均需可访问；减少长时间动画和高频重绘。

## 平台交付与恢复

小红书实际承载形态及平台规范尚未核实。先按可独立运行的静态移动端 Web 原型设计；在平台要求明确后决定是否需要适配其容器、登录、分享或审核能力。不得假设可直接将普通 H5 当作原生小程序发布。

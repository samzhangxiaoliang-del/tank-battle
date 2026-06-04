# 坦克大战 (Tank Battle)

一个使用 HTML5 Canvas 和 JavaScript 制作的经典坦克大战游戏。

## 在线试玩

[点击这里在线游玩](https://samzhangxiaoliang-del.github.io/tank-battle/)

## 游戏特色

- 经典复古像素风格
- 流畅的射击与移动体验
- 多种敌人类型，AI 智能寻敌
- 砖墙、钢墙等不同障碍物
- 多关卡渐进难度
- 粒子爆炸特效
- 基地保卫机制

## 操作说明

| 按键 | 功能 |
|------|------|
| W / ↑ | 向上移动 |
| S / ↓ | 向下移动 |
| A / ← | 向左移动 |
| D / → | 向右移动 |
| 空格 | 射击 |
| P | 暂停/继续 |

## 本地运行

直接在浏览器中打开 `index.html` 文件即可开始游戏。

```bash
git clone https://github.com/你的用户名/tankj.git
cd tankj
# 在浏览器中打开 index.html
```

## 技术栈

- HTML5 Canvas
- 原生 JavaScript (ES6+)
- 无外部依赖

## 游戏规则

1. 控制绿色坦克移动并射击
2. 摧毁所有敌方坦克（红色）进入下一关
3. 保护基地（红色标记）不被摧毁
4. 每关敌人数量和速度会逐渐增加
5. 生命值为0或基地被摧毁则游戏结束

## License

MIT

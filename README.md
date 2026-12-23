# 世界城市历史地图 · World City History Map

一个公开的互动世界地图项目：点击世界主要城市，即可查看它的简要历史沿革时间线。

## 功能

- 世界地图上标注 27 座主要城市（亚洲、欧洲、非洲、北美洲、南美洲、大洋洲）
- 点击城市圆点或左侧列表，右侧属性页显示城市简介与起源/建城时间，并有「热门景点 / 历史沿革」两个标签页，默认显示热门景点
- 按地区筛选、按城市名 / 英文名 / 国家搜索
- 纯静态站点，无构建步骤；地图使用 MapLibre GL + OpenFreeMap 矢量底图（免费、免 API Key）

## 本地运行

直接用浏览器打开 `index.html`，或起一个静态服务器：

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

## 部署到 GitHub Pages

仓库 Settings → Pages → Source 选择 `main` 分支根目录，保存后即可通过 GitHub Pages 访问。

## 数据说明

城市数据在 `data/cities.js`，每座城市包含名称、英文名、国家、地区、坐标、起源时间、简介与时间线。历史为简要沿革，古代城市的起源年代多为约数；欢迎通过 Issue 或 Pull Request 补充城市、校订年代。

## 结构

```
index.html      页面入口
styles.css      样式
app.js          地图与交互逻辑
data/cities.js  城市与历史数据
data/attractions.js  热门景点数据
```

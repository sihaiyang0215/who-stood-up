# 谁站出来了 · Who Stood Up

追踪亚裔遭受严重暴力袭击后，负有责任的官员**说了什么、做了什么**。

- 名单按选区和职权机械决定，**不论党派**
- 区分"不痛不痒的哀悼"和"明确谴责施暴者、要求追责"
- 职位越高、权力越大，越需要真正动用权力才能拿分
- 规则详见 [METHODOLOGY.md](METHODOLOGY.md)

## 本地预览

```bash
python3 -m http.server 8000
```

然后打开 http://localhost:8000

## 添加事件

1. 在 `data/incidents/` 新建 `<id>.json`（格式参考 `example.json`）
2. 把 id 加到 `data/index.json`
3. 每条记录必须附来源链接，`status` 为 `verified` 才计分

## 部署

GitHub Pages：Settings → Pages → Deploy from branch → `main` / root。

# 金融工程在线复习

[直接打开课程](https://study-production-552063a4.up.railway.app/)。普通访客的笔记和进度仅保存在自己的浏览器。个人设备首次使用私人同步入口，之后可直接打开课程。请勿分享私人入口。

## 部署与更新

Railway Function 使用 Bun 及挂载到 /data 的持久卷。部署 server.ts 前，在本机分别用 upload.key、sync.key 原始字节的 SHA-256 小写十六进制值替换 UPLOAD_HASH、SYNC_HASH。两份独立随机密钥、私人入口和替换后的源码均不得提交。私人入口格式为站点根地址加 /pair# 和同步密钥。站点地址在 publish.py 中配置。

使用 Python 3.10 和 requests，在金融工程目录依次执行以下命令。最后一步会发布云同步版与访客版脚本。

    python work/cloud/publish.py
    python work/cloud/images.py --publish
    python work/cloud/build.py --publish

仅修改同步脚本时执行最后一条即可。服务器代码需要单独更新 Railway Function。Git 推送不会自动发布。

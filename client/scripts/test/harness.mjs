import { createRequire } from 'node:module'
import { createServer as createVite } from 'vite'

const require = createRequire(import.meta.url)

export async function startFakeApi(dbFile) {
    const jsonServer = require('json-server')
    const app = jsonServer.create()
    app.use(jsonServer.defaults({ logger: false }))
    app.use(jsonServer.router(dbFile))
    const server = await new Promise((resolve) => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s))
    })
    return {
        base: `http://127.0.0.1:${server.address().port}`,
        close: () => new Promise((resolve) => { server.closeAllConnections?.(); server.close(resolve) }),
    }
}

export async function loadProject(root, apiBase, modules) {
    if (apiBase) process.env.VITE_API_URL = apiBase
    const vite = await createVite({
        root, configFile: false, logLevel: 'silent', appType: 'custom',
        server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
    })
    const loaded = {}
    for (const [name, path] of Object.entries(modules)) loaded[name] = await vite.ssrLoadModule(path)
    return { ...loaded, close: () => vite.close() }
}

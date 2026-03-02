"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const auth_1 = __importDefault(require("./routes/auth"));
const plans_1 = __importDefault(require("./routes/plans"));
const net_1 = __importDefault(require("net"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use('/api/auth', auth_1.default);
app.use('/api/plan', plans_1.default);
// In production, serve the client build (Vite) from the client/dist folder
if (process.env.NODE_ENV === 'production') {
    const clientDist = path_1.default.join(__dirname, '../../client/dist');
    app.use(express_1.default.static(clientDist));
    app.get('*', (req, res) => {
        res.sendFile(path_1.default.join(clientDist, 'index.html'));
    });
}
// Find an available port starting at desiredPort
async function findAvailablePort(startPort, maxTries = 10) {
    for (let p = startPort; p < startPort + maxTries; p++) {
        const isFree = await new Promise((resolve) => {
            const tester = net_1.default.createServer();
            const cleanup = () => {
                try {
                    tester.close();
                }
                catch (_) { }
            };
            tester.once('error', (err) => {
                cleanup();
                resolve(false);
            });
            tester.once('listening', () => {
                cleanup();
                resolve(true);
            });
            // listen without host to cover IPv4/IPv6 cases
            try {
                tester.listen(p);
            }
            catch (e) {
                cleanup();
                resolve(false);
            }
        });
        if (isFree)
            return p;
    }
    // fallback to startPort if none found
    return startPort;
}
async function start() {
    const desired = Number(process.env.PORT || 4000);
    const port = await findAvailablePort(desired, 20);
    if (port !== desired) {
        console.warn(`Port ${desired} in use — falling back to ${port}. Update client API_BASE if needed.`);
    }
    const server = app.listen(port, () => {
        console.log(`Server running on port ${port}`);
    });
    // graceful shutdown signals
    const shutdown = () => {
        console.log('Shutting down server...');
        server.close(() => process.exit(0));
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}
start().catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
});

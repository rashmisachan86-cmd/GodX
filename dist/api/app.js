"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const body_parser_1 = __importDefault(require("body-parser"));
const auth_1 = __importDefault(require("./auth"));
const messages_1 = __importDefault(require("./messages"));
const app = (0, express_1.default)();
app.use(body_parser_1.default.json());
// Routes
app.use('/auth', auth_1.default);
app.use('/messages', messages_1.default);
// Health check
app.get('/', (req, res) => res.send('API Running'));
const port = process.env.PORT || 3000;
if (require.main === module) {
    app.listen(port, () => {
        console.log(`Server running on port ${port}`);
    });
}
exports.default = app;

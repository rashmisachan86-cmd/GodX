import express from 'express';
import bodyParser from 'body-parser';
import authRouter from './auth';
import messagesRouter from './messages';

const app = express();
app.use(bodyParser.json());

// Routes
app.use('/auth', authRouter);
app.use('/messages', messagesRouter);

// Health check
app.get('/', (req, res) => res.send('API Running'));

const port = process.env.PORT || 3000;

if (require.main === module) {
    app.listen(port, () => {
        console.log(`Server running on port ${port}`);
    });
}

export default app;

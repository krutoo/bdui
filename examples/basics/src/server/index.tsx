import { renderToJSON } from '@krutoo/bdui';
import { wait } from '@krutoo/utils';
import { format } from 'date-fns';
import express from 'express';
import { Accordion } from '#components/accordion/mod.ts';
import { Paragraph } from '#components/paragraph/mod.ts';
import { Text } from '#components/text/mod.ts';
import { ExamplePage } from '#pages/example-page/mod.ts';
import { posts, status, users } from './data.ts';

const app = express();

app.use(express.json());

app.use(async (req, res, next) => {
  if (req.query.delay) {
    await wait(parseInt(`${req.query.delay}`) || 0);
  }

  next();
});

// API endpoints

app.put('/status', async (req, res) => {
  if (!req.body.status) {
    return res.status(422).send({ message: 'Missing status' });
  }

  const reason = req.body.reason;

  if (['bar', 'baz'].includes(req.body.status) && !req.body.reason) {
    return res.status(422).send({ message: 'Missing reason' });
  }

  if (typeof reason === 'string') {
    if (reason.length < 3) {
      res.status(422).send({ message: 'reason is too short' });
      return;
    }

    if (reason.length > 100) {
      res.status(422).send({ message: 'reason is too long' });
      return;
    }
  }

  status.value = req.body.status;
  status.history.push({
    date: format(new Date(), 'dd.MM.yyyy, HH:mm'),
    value: req.body.status,
  });

  res.send();
});

app.get('/users', async (req, res) => {
  res.contentType('application/json').send(JSON.stringify(users.slice(0, 10)));
});

app.get('/posts', async (req, res) => {
  const limit = parseInt(`${req.query.limit ?? '10'}`) || 0;
  const skip = parseInt(`${req.query.skip ?? '0'}`) || 0;

  res.contentType('application/json').send(
    JSON.stringify({
      posts: posts.slice(skip, skip + limit),
      limit,
      skip,
      total: posts.length,
    }),
  );
});

// BDUI endpoints:

app.get('/bdui/page', async (req, res) => {
  res.contentType('application/json').send(
    JSON.stringify(
      {
        ui: {
          tree: renderToJSON(ExamplePage()),
        },
      },
      null,
      2,
    ),
  );
});

app.get('/bdui/status', async (req, res) => {
  res.contentType('application/json').send(
    JSON.stringify({
      ui: {
        replacers: {
          status_info: renderToJSON(
            <>
              <Text value={`Status: ${status.value}`} />
              <Accordion>
                <Accordion.Summary>History</Accordion.Summary>
                <Accordion.Content>
                  {status.history.map((item, index) => (
                    <Paragraph key={index}>
                      {item.date}: {item.value}
                    </Paragraph>
                  ))}
                </Accordion.Content>
              </Accordion>
            </>,
          ),
        },
      },
    }),
  );
});

app.get('/bdui/users', async (req, res) => {
  res.contentType('application/json').send(
    JSON.stringify({
      ui: {
        replacers: {
          users_domain_slot: renderToJSON(<Text value='Atomic users slot is here!' />),
        },
      },
    }),
  );
});

app.listen(3200, () => {
  // eslint-disable-next-line no-console
  console.log('Server started on http://localhost:3200');
});

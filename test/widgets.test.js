import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { GENERATORS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { forgetGenerators } from '../src/devices/generator.js';
import { createPoller } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { mockRehlko } from './helpers/rehlko-fake.js';

const config = normalizeConfig({ email: 'a@b.c', password: 'secret' });
const widget = WIDGETS[GENERATORS_WIDGET];
const getContent = () => widget.get(createFakeGladys(), { settings: {}, language: 'en', config });

test('the widget is valid with no generator read yet', async () => {
  forgetGenerators();
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the widget shows the state read by a poll', async (t) => {
  mockRehlko(t);
  forgetGenerators();
  const gladys = createFakeGladys();
  await createPoller()(
    gladys,
    { external_id: gladys.externalIds('generator', '42').device },
    config,
  );
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].value, 'Running');
  assert.equal(status.items[1].value, 'Standby');
});

test('the refresh button is handled and answers a short toast', async (t) => {
  mockRehlko(t);
  const gladys = createFakeGladys();
  const [button] = (await getContent()).components.filter((c) => c.type === 'button');
  const message = await widget.action(gladys, { actionKey: button.action.key, params: {}, config });
  assert.ok(message.en.length <= 200);
  for (const lang of ['fr', 'de', 'es']) {
    assert.ok(message[lang]);
  }
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(createFakeGladys(), { actionKey: 'unknown', params: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});

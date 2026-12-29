import { defineChildren } from 'alemonjs';
import { lifecycle } from './app/lifecycle';
import { cheeseExpose } from '@src/expose/index';
import response from '@src/router';
import koaRouter from '@src/api-router';
export { cheeseExpose } from '@src/expose/index';

export default defineChildren({
  register() {
    return {
      response,
      koaRouter,
      expose: cheeseExpose,
    };
  },
  ...lifecycle,
});

import { clearSessions } from './sessions';
import { stopCache } from '@src/infrastructure/materials/cache';
import { finishInstalls } from '@src/infrastructure/materials/installer';
import { initPngList, finishPngWrites } from '@src/features/uni_emotions/service';
import { resetStorage } from '@src/infrastructure/storage/files';
import { initMaterials } from '@src/infrastructure/materials/index';
import { closeStores } from '@src/infrastructure/storage/sqlite';
import { closeRenderer } from '@src/infrastructure/render/browser';
import { getConfig } from 'alemonjs';
import pkgJson from '../../package.json';
import { cancelTask, scheduleTask } from './tasks';
import { reopenMarryStore } from '@src/features/marry/service/marriage';
import { reopenMemeStore } from '@src/features/meme/store';
import { reopenLuckStore, resetExpiredTested } from '@src/features/luck/store';
import { disposeGames } from '@src/features/meme/service';
import Cfg from './config';
export const lifecycle = {
  async onCreated() {
    reopenLuckStore();
    reopenMemeStore();
    reopenMarryStore();
    try {
      await Cfg.start();
      await initPngList();
      await initMaterials();
    } catch (error) {
      await Cfg.dispose();
      resetStorage();
      closeStores();
      throw error;
    }
    scheduleTask('reset-luck-tested', resetExpiredTested);
    const APP_NAME = pkgJson.name;
    const botConfig = getConfig();
    logger.info(
      `[${APP_NAME}]在线管理地址：http://${'127.0.0.1'}:${botConfig.value?.serverPort || 17187}/apps/${APP_NAME}`
    );
    if (!botConfig.value?.serverPort)
      logger.warn(`[${APP_NAME}]未在 alemon.config.yaml中配置 serverPort ，网页可能无法访问！`);

    logger.info(`[${APP_NAME}] Loaded successfully!`);
  },

  async onDispose() {
    cancelTask('reset-luck-tested');
    clearSessions();
    disposeGames();
    closeStores();
    await Promise.all([Cfg.dispose(), closeRenderer(), stopCache(), finishInstalls(), finishPngWrites()]);
    resetStorage();
  },
};

import { sendAtText } from './cardReply';

export function useErrorHandler(error: Error | string) {
  return sendAtText(error instanceof Error ? error.message : error, {
    buttons: [[['奶酪帮助', '/奶酪帮助']]],
  });
}

export async function useErrorContext(callback: () => any) {
  try {
    await callback();
  } catch (error: any) {
    logger?.error?.('[cheese]', error);
    return useErrorHandler(error);
  }
}

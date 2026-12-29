import { Format, useEvent, useMessage } from 'alemonjs';

type SendCallback = (fmt: Format, e: ReturnType<typeof useEvent>[0]) => Format;

export function SendOnce(callback: SendCallback) {
  const [event] = useEvent();
  const [message] = useMessage();
  const format = Format.create();
  return message.send({ format: callback(format, event) });
}

export function Send(
  callback: (
    Fmt: typeof Format,
    e: ReturnType<typeof useEvent>[0],
    msg: ReturnType<typeof useMessage>[0]
  ) => Format | Promise<void>
) {
  const [event] = useEvent();
  const [message] = useMessage();
  const f = callback(Format, event, message);
  if (f instanceof Promise) {
    return f;
  } else {
    return message.send({ format: f });
  }
}

export { sendCard, sendAtText, sendAtImage } from './cardReply';

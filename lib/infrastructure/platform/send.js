import { sendAtImage, sendAtText, sendCard } from "./cardReply.js";
import { Format, useEvent, useMessage } from "alemonjs";

// src/infrastructure/platform/send.ts
function SendOnce(callback) {
	const [event] = useEvent();
	const [message] = useMessage();
	const format = Format.create();
	return message.send({ format: callback(format, event) });
}
function Send(callback) {
	const [event] = useEvent();
	const [message] = useMessage();
	const f = callback(Format, event, message);
	if (f instanceof Promise) return f;
	else return message.send({ format: f });
}

export { Send, SendOnce, sendAtImage, sendAtText, sendCard };
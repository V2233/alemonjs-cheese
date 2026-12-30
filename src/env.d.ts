/// <reference types="lvyjs/env" />
/// <reference types="alemonjs/env" />

declare module '*.css' {
  const path: string;
  export default path;
}

declare module 'cheese:public/apps/geng/question/*' {
  const data: Uint8Array;
  export default data;
}
declare module 'cheese:*' {
  const text: string;
  export default text;
}

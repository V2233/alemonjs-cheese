interface ITheme {
  luck_animation?: boolean;
  luck_animation_seconds?: number;
  favor_milestones?: boolean;
  bgurl: string;
  mask_color: string;
  mask_opacity: number;
  mask_degree: number;
  width: string;
  header_visible: boolean;
  model: 'light' | 'dark' | 'custom';
  ratio: number;
  compress: number;
  quality: number;
}

interface IAi {
  api_key: string;
  model: string;
  is_open: boolean;
  prefix: string;
  ctx_num: number;
}

interface IMeme {
  interval: number;
  timeout: number;
  merge_result?: boolean;
  merge_img: boolean;
}

interface ICompositeImg {
  enabled?: boolean;
  hybrid_mode: string;
}

interface IHelp {
  default: any;
  custom: any;
}

interface IMermaid {
  use_theme: boolean;
}

export interface ICfgKey {
  materials: { mirrors: string[] };
  theme: ITheme;
  meme: IMeme;
  composite_img: ICompositeImg;
  ai: IAi;
  help: IHelp;
  mermaid: IMermaid;
}

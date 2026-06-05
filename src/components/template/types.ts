export type TemplateType = 'text' | 'flex' | 'image' | 'imagemap';

export interface TemplateFormData {
  name: string;
  type: TemplateType;
  content: string;
  altText: string;
}

export const defaultFormData: TemplateFormData = {
  name: '',
  type: 'text',
  content: '',
  altText: ''
};

export const templateTypeConfig: Record<TemplateType, {
  label: string;
  icon: string;
  badgeVariant: 'default' | 'secondary' | 'outline' | 'destructive';
  color: string;
}> = {
  text: { label: 'Text', icon: 'FileText', badgeVariant: 'default', color: 'bg-blue-500/10 text-blue-600' },
  flex: { label: 'Flex', icon: 'Code', badgeVariant: 'secondary', color: 'bg-purple-500/10 text-purple-600' },
  image: { label: 'Image', icon: 'Image', badgeVariant: 'outline', color: 'bg-emerald-500/10 text-emerald-600' },
  imagemap: { label: 'ImageMap', icon: 'Map', badgeVariant: 'destructive', color: 'bg-amber-500/10 text-amber-600' },
};

export const getPlaceholder = (type: TemplateType): string => {
  switch (type) {
    case 'text':
      return 'กรุณาใส่เนื้อหาข้อความ...';
    case 'flex':
      return '{\n  "type": "bubble",\n  "body": {\n    "type": "box",\n    "layout": "vertical",\n    "contents": [\n      {\n        "type": "text",\n        "text": "Hello World!",\n        "weight": "bold",\n        "size": "xl"\n      }\n    ]\n  }\n}';
    case 'image':
      return 'https://example.com/image.jpg';
    case 'imagemap':
      return '{\n  "baseUrl": "https://example.com/image",\n  "altText": "Image Map",\n  "baseSize": { "width": 1040, "height": 1040 },\n  "actions": []\n}';
    default:
      return '';
  }
};

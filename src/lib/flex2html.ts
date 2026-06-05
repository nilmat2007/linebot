// Flex2HTML Renderer - LINE Official Flex Message to HTML converter
// This utility converts LINE Flex Message JSON to HTML for preview

export function flex2html(element: HTMLElement | string, json: any): string {
  const elementId = typeof element === 'string' ? element : element.id;
  const targetElement = typeof element === 'string' ? document.getElementById(elementId) : element;
  
  if (!targetElement) return '';

  let carousel = carousel_struc();
  let result = '';

  if (json?.type === 'flex') {
    const contents = json.contents;
    if (contents?.type === 'bubble') {
      result = bubble_object(contents);
      carousel = carousel.replace('<!-- inner -->', result);
    } else if (contents?.type === 'carousel') {
      contents.contents?.forEach((obj: any) => {
        let result = bubble_object(obj);
        result = result.replace('<!-- content -->', '');
        result = result.replace('<!-- inner -->', '');
        carousel = carousel.replace('<!-- inner -->', result + '<!-- inner -->');
      });
    }
  }
  
  targetElement.innerHTML = carousel;
  return carousel;
}

function bubble_object(json: any): string {
  const { hero, header, body, footer } = json;
  let hero_object = hero_struc(json);
  let header_object = header_struc(json);
  let body_object = body_struc(json);
  let footer_object = footer_struc(json);
  let bubble = bubble_struc(json);

  // Process hero
  let box = '';
  if (hero?.type === 'video') {
    box = hero_box_video(hero);
  } else if (hero?.type === 'image') {
    box = convert_object('', hero);
  } else if (hero?.type === 'box') {
    box = box_object(hero);
    const layout = hero.layout;
    box = box_recursive(box, layout, hero.contents);
  }
  hero_object = hero_object.replace('<!-- inner -->', box);
  
  // Process header
  box = '';
  if (header?.type === 'box') {
    box = box_object(header);
    const layout = header.layout;
    box = box_recursive(box, layout, header.contents);
  }
  header_object = header_object.replace('<!-- inner -->', box);

  // Process body
  box = '';
  if (body?.type === 'box') {
    box = box_object(body);
    const layout = body.layout;
    box = box_recursive(box, layout, body.contents);
  }
  body_object = body_object.replace('<!-- inner -->', box);

  // Process footer
  box = '';
  if (footer?.type === 'box') {
    box = box_object(footer);
    const layout = footer.layout;
    box = box_recursive(box, layout, footer.contents);
  }
  footer_object = footer_object.replace('<!-- inner -->', box);
   
  bubble = bubble.replace('<!-- hero -->', hero_object);
  bubble = bubble.replace('<!-- header -->', header_object);
  bubble = bubble.replace('<!-- body -->', body_object);
  bubble = bubble.replace('<!-- footer -->', footer_object);
  
  return bubble;
}

function hero_box_video(hero: any): string {  
  return `<div class="ExCover MdImg ExFull"><div><video width="100%" poster="${hero?.previewUrl}" controls>
    <source src="${hero?.url}" type="video/mp4">
    <source src="${hero?.url}" type="video/ogg">
    <source src="${hero?.url}" type="video/webm">
  </video></div></div>`;
}

function box_recursive(parent_box: string, layout: string, json: any[]): string {
  const result: string[] = [];
  json.forEach((obj, index) => {
    let temp;
    if (obj.type === 'box') {
      let temp2 = box_object(obj);
      const layout2 = obj.layout;
      temp = box_recursive(temp2, layout2, obj.contents);
    } else if (obj.type === 'text' && obj.contents && obj.contents.length > 0) {
      let temp2 = convert_object(layout, obj);
      const layout2 = obj.layout;
      temp = box_recursive(temp2, layout2, obj.contents);
    } else {
      temp = convert_object(layout, obj);
    }
    result[index] = temp;
  });
  
  json.forEach((obj, index) => {
    result[index] = result[index].replace('<!-- content -->', '');
    parent_box = parent_box.replace('<!-- content -->', result[index] + '<!-- content -->');
  });

  return parent_box;
}

function convert_object(layout: string, json: any): string {
  let object;
  switch (json.type) {
    case 'image':
      object = image_object(json);
      break;
    case 'icon':
      object = icon_object(json);
      break;
    case 'text':
      object = text_object(json);
      break;
    case 'span':
      object = span_object(json);
      break;
    case 'button':
      object = button_object(json);
      break;
    case 'filler':
      object = filler_object(json);
      break;
    case 'spacer':
      object = spacer_object(json);
      break;
    case 'separator':
      object = separator_object(layout, json);
      break;
    default:
      object = '';
  }
  return object;
}

function box_object(json: any): string {
  let style = '';
  const {
    layout, position, flex, spacing, margin, width, height, backgroundColor,
    borderColor, borderWidth, cornerRadius, justifyContent, alignItems,
    offsetTop, offsetBottom, offsetStart, offsetEnd, paddingAll, paddingTop,
    paddingBottom, paddingStart, paddingEnd, background, maxWidth, maxHeight
  } = json;

  let layout1, layout2;
  if (layout === 'baseline') {
    layout1 = 'hr';
    layout2 = 'bl';
  } else if (layout === 'horizontal') {
    layout1 = 'hr';
    layout2 = '';
  } else if (layout === 'vertical') {
    layout1 = 'vr';
    layout2 = '';
  }

  let fl = '';
  if (flex > 3) {
    style += `-webkit-box-flex:${flex};flex-grow:${flex};`;
  } else {
    fl = (flex >= 0) ? `fl${flex}` : '';
  }

  const exabs = (position === 'absolute') ? 'ExAbs' : '';
  
  let spc = '';
  if (spacing && spacing.indexOf("px") >= 0) {
    spc = '';
  } else {
    spc = (spacing) ? 'spc' + upperalldigit(spacing) : '';
  }

  let exmgn = '';
  if (margin && margin.indexOf("px") >= 0) {
    style += `margin-top:${margin};`;
    exmgn = '';
  } else {
    exmgn = (margin) ? 'ExMgnT' + upperalldigit(margin) : '';
  }

  if (width && width !== '') {
    style += `width:${width}; max-width:${width};`;
  }
  if (height && height !== '') {
    style += `height:${height};`;
  }
  if (backgroundColor) {
    style += `background-color:${backgroundColor} !important;`;
  }
  if (borderColor) {
    style += `border-color:${borderColor} !important;`;
  }

  let ExBdr = '';
  if (borderWidth && borderWidth.indexOf("px") >= 0) {
    style += `border-width:${borderWidth};`;
    ExBdr = '';
  } else {
    switch (borderWidth) {
      case 'none':
        ExBdr = 'ExBdrWdtNone';
        break;
      case 'light':
        ExBdr = 'ExBdrWdtLgh';
        break;
      case 'normal':
        ExBdr = 'ExBdrWdtNml';
        break;
      case 'medium':
        ExBdr = 'ExBdrWdtMdm';
        break;
      case 'semi-bold':
        ExBdr = 'ExBdrWdtSbd';
        break;
      case 'bold':
        ExBdr = 'ExBdrWdtBld';
        break;
      default:
        ExBdr = '';
    }
  }

  let ExBdrRad = '';
  if (cornerRadius && cornerRadius.indexOf("px") >= 0) {
    style += `border-radius:${cornerRadius};`;
    ExBdrRad = '';
  } else {
    ExBdrRad = (cornerRadius) ? 'ExBdrRad' + upperalldigit(cornerRadius) : '';
  }
  
  let jfc = '';
  if (justifyContent && justifyContent !== '') {
    switch (justifyContent) {
      case 'center':
        jfc = 'itms-jfcC';
        break;
      case 'flex-start':
        jfc = 'itms-jfcS';
        break;
      case 'flex-end':
        jfc = 'itms-jfcE';
        break;
      case 'space-between':
        jfc = 'itms-jfcSB';
        break;
      case 'space-around':
        jfc = 'itms-jfcSA';
        break;
      case 'space-evenly':
        jfc = 'itms-jfcSE';
        break;
      default:
        jfc = '';
    }
  }

  let alg = '';
  if (alignItems && alignItems !== '') {
    switch (alignItems) {
      case 'center':
        alg = 'itms-algC';
        break;
      case 'flex-start':
        alg = 'itms-algS';
        break;
      case 'flex-end':
        alg = 'itms-algE';
        break;
      default:
        alg = '';
    }
  }

  // Handle offsets and padding
  const ext = offsetTop ? 'ExT' + upperalldigit(offsetTop) : '';
  const exb = offsetBottom ? 'ExB' + upperalldigit(offsetBottom) : '';
  const exl = offsetStart ? 'ExL' + upperalldigit(offsetStart) : '';
  const exr = offsetEnd ? 'ExR' + upperalldigit(offsetEnd) : '';
  
  const ExPadA = paddingAll ? 'ExPadA' + upperalldigit(paddingAll) : '';
  const ExPadT = paddingTop ? 'ExPadT' + upperalldigit(paddingTop) : '';
  const ExPadB = paddingBottom ? 'ExPadB' + upperalldigit(paddingBottom) : '';
  const ExPadL = paddingStart ? 'ExPadL' + upperalldigit(paddingStart) : '';
  const ExPadR = paddingEnd ? 'ExPadR' + upperalldigit(paddingEnd) : '';

  if (background && background.type === 'linearGradient') {
    const centerPosition = background.centerPosition || '50%';
    if (background.centerColor) {
      style += `background: linear-gradient(${background.angle}, ${background.startColor} 0%, ${background.centerColor} ${centerPosition}, ${background.endColor} 100%);`;
    } else {
      style += `background: linear-gradient(${background.angle}, ${background.startColor} 0%, ${background.endColor} 100%);`;
    }
  }

  return `<div class="MdBx ${layout1} ${layout2} ${fl} ${exabs} ${exmgn} ${spc} ${ExBdr} ${ExBdrRad} ${jfc} ${alg} ${ext} ${exb} ${exl} ${exr} ${ExPadA} ${ExPadT} ${ExPadB} ${ExPadL} ${ExPadR}" style="${style}"><!-- content --></div>`;
}

function text_object(json: any): string {
  let style2 = '';
  const { flex, margin, size, position, align, gravity, text, color, weight, style, decoration, wrap, offsetTop, offsetBottom, offsetStart, offsetEnd, lineSpacing, maxLines } = json;
  
  let fl = '';
  if (flex > 3) {
    style2 += `-webkit-box-flex:${flex};flex-grow:${flex};`;
  } else {
    fl = (flex >= 0) ? `fl${flex}` : '';
  }

  const exabs = (position === 'absolute') ? 'ExAbs' : '';
  const exmgn = (margin) ? 'ExMgnL' + upperalldigit(margin) : '';
  const alg = (align === 'start' || align === 'end' || align === 'center') ? 'ExAlg' + upper1digit(align) : '';
  const grv = (gravity === 'bottom' || gravity === 'center') ? 'grv' + upper1digit(gravity) : '';
  
  let sizeClass = (!size || size === '') ? 'md' : size;
  if (sizeClass.indexOf("px") >= 0) {
    style2 += `font-size:${sizeClass};`;
    sizeClass = '';
  } else {
    sizeClass = 'Ex' + upperalldigit(sizeClass);
  }

  if (color && color !== '') {
    style2 += `color:${color};`;
  }

  const ExWB = (weight === 'bold') ? 'ExWB' : '';
  const ExFntSty = (style === 'normal') ? 'ExFntStyNml' : (style === 'italic') ? 'ExFntStyIt' : '';
  const ExTxtDec = (decoration === 'line-through') ? 'ExTxtDecLt' : (decoration === 'underline') ? 'ExTxtDecUl' : (decoration === 'none') ? 'ExTxtDecNone' : '';
  const ExWrap = (wrap === true) ? 'ExWrap' : '';

  const ext = offsetTop ? 'ExT' + upperalldigit(offsetTop) : '';
  const exb = offsetBottom ? 'ExB' + upperalldigit(offsetBottom) : '';
  const exl = offsetStart ? 'ExL' + upperalldigit(offsetStart) : '';
  const exr = offsetEnd ? 'ExR' + upperalldigit(offsetEnd) : '';

  if (lineSpacing && lineSpacing.indexOf("px") >= 0) {
    const lineHeight = (parseInt(lineSpacing.replace('px', '')) + 15) + 'px';
    style2 += `line-height:${lineHeight};`;
  }

  // Handle maxLines
  if (maxLines && maxLines > 0) {
    style2 += `display: -webkit-box; -webkit-line-clamp: ${maxLines}; -webkit-box-orient: vertical; overflow: hidden;`;
  }

  const textContent = text || '';
  return `<div class="MdTxt ${fl} ${exabs} ${exmgn} ${alg} ${grv} ${sizeClass} ${ExWB} ${ExFntSty} ${ExTxtDec} ${ExWrap} ${ext} ${exb} ${exl} ${exr}" style="${style2}"><p>${textContent}<!-- content --></p></div>`;
}

function image_object(json: any): string {
  let style = '';
  let style2 = '';
  const { aspectMode, size, aspectRatio, url, position, flex, margin, align, gravity, backgroundColor, offsetTop, offsetBottom, offsetStart, offsetEnd, action } = json;
  let styleimg = `background-image:url('${url}');`;
  
  if (backgroundColor) {
    styleimg += `background-color:${backgroundColor} !important;`;
  }

  const aspectModeClass = (!aspectMode || aspectMode === '') ? 'fit' : aspectMode;
  let sizeClass = (!size || size === '') ? 'md' : size;
  
  const aspectModeUpperCase = upperalldigit(aspectModeClass);
  
  if (sizeClass.indexOf("px") >= 0 || sizeClass.indexOf("%") >= 0) {
    style2 += `width:${sizeClass};`;
    sizeClass = '';
  } else {
    sizeClass = 'Ex' + upperalldigit(sizeClass);
  }
      
  let ratio;
  if (!aspectRatio || aspectRatio === '') {
    ratio = '100';
  } else {
    const ratioArray = aspectRatio.split(':');
    ratio = (parseInt(ratioArray[1]) * 100 / parseInt(ratioArray[0])).toString();
  }

  let fl = '';
  if (flex > 3) {
    style += `-webkit-box-flex:${flex};flex-grow:${flex};`;
  } else {
    fl = (flex >= 0) ? `fl${flex}` : '';
  }

  const exabs = (position === 'absolute') ? 'ExAbs' : '';
  const exmgn = (margin) ? 'ExMgnT' + upperalldigit(margin) : '';
  const algClass = (align === 'start' || align === 'end') ? 'alg' + upper1digit(align) : '';
  const grv = (gravity === 'bottom' || gravity === 'center') ? 'grv' + upper1digit(gravity) : '';

  const ext = offsetTop ? 'ExT' + upperalldigit(offsetTop) : '';
  const exb = offsetBottom ? 'ExB' + upperalldigit(offsetBottom) : '';
  const exl = offsetStart ? 'ExL' + upperalldigit(offsetStart) : '';
  const exr = offsetEnd ? 'ExR' + upperalldigit(offsetEnd) : '';

  const imageContent = `<div style="${style2}">
    <a style="padding-bottom:${ratio}%;">
      <span style="${styleimg}"></span>
    </a>
  </div>`;

  return `<div class="MdImg Ex${aspectModeUpperCase} ${fl} ${sizeClass} ${exabs} ${exmgn} ${algClass} ${grv} ${ext} ${exb} ${exl} ${exr}" style="${style}">
    ${imageContent}
  </div>`;
}

function button_object(json: any): string {
  let style2 = '';
  let style3 = '';
  const { flex, margin, position, height, style, color, gravity, action, adjustMode } = json;

  let fl = '';
  if (flex > 3) {
    style2 += `-webkit-box-flex:${flex};flex-grow:${flex};`;
  } else {
    fl = (flex >= 0) ? `fl${flex}` : '';
  }

  const exabs = (position === 'absolute') ? 'ExAbs' : '';
  const exmgn = (margin) ? 'ExMgnT' + upperalldigit(margin) : '';
  const heightClass = (!height || height === '' || height === 'md') ? '' : 'Ex' + upperalldigit(height);
  const grv = (gravity === 'bottom' || gravity === 'center') ? 'grv' + upper1digit(gravity) : '';

  let ExBtn = 'ExBtnL';
  if (style && style !== '') {
    switch (style) {
      case 'link':
        ExBtn = 'ExBtnL';
        break;
      case 'primary':
        ExBtn = 'ExBtn1';
        break;
      case 'secondary':
        ExBtn = 'ExBtn2';
        break;
      default:
        ExBtn = 'ExBtnL';
    }
  }

  if (color) {
    style3 += (style === 'link') ? `color:${color} !important;` : `background-color:${color} !important;`;
  }

  const actionObj = action || { type: 'none' };
  
  return `<div class="MdBtn ${ExBtn} ${heightClass} ${fl} ${exabs} ${exmgn} ${grv}" style="${style2}">
    <a style="${style3}">
      <div>${actionObj.label || 'Button'}</div>
    </a>
  </div>`;
}

function icon_object(json: any): string {
  const { size, url, position, margin, offsetTop, offsetBottom, offsetStart, offsetEnd } = json;
  let style2 = '';
  const styleimg = `background-image:url('${url}');width:1em;`;
  
  let sizeClass = (!size || size === '') ? 'md' : size;
  if (sizeClass.indexOf("px") >= 0) {
    style2 += `font-size:${sizeClass};`;
    sizeClass = '';
  } else {
    sizeClass = 'Ex' + upperalldigit(sizeClass);
  }

  const exabs = (position === 'absolute') ? 'ExAbs' : '';
  const exmgn = (margin) ? 'ExMgnT' + upperalldigit(margin) : '';
  
  const ext = offsetTop ? 'ExT' + upperalldigit(offsetTop) : '';
  const exb = offsetBottom ? 'ExB' + upperalldigit(offsetBottom) : '';
  const exl = offsetStart ? 'ExL' + upperalldigit(offsetStart) : '';
  const exr = offsetEnd ? 'ExR' + upperalldigit(offsetEnd) : '';
  
  return `<div class="MdIco fl0 ${sizeClass} ${exabs} ${exmgn} ${ext} ${exb} ${exl} ${exr}" style="${style2}">
    <div><span style="${styleimg}"></span></div>
  </div>`;
}

function span_object(json: any): string {
  let style2 = '';
  const { text, size, color, weight, style, decoration } = json;
  
  let sizeClass = '';
  if (size && size !== '') {
    if (size.indexOf("px") >= 0) {
      style2 += `font-size:${size};`;
      sizeClass = '';
    } else {
      sizeClass = 'Ex' + upperalldigit(size);
    }
  }
  
  if (color && color !== '') {
    style2 += `color:${color};`;
  }

  const ExWB = (weight === 'bold') ? 'ExWB' : '';
  const ExFntSty = (style === 'normal') ? 'ExFntStyNml' : (style === 'italic') ? 'ExFntStyIt' : '';
  const ExTxtDec = (decoration === 'line-through') ? 'ExTxtDecLt' : (decoration === 'underline') ? 'ExTxtDecUl' : (decoration === 'none') ? 'ExTxtDecNone' : '';
  
  return `<span class="MdSpn ${ExWB} ${sizeClass} ${ExFntSty} ${ExTxtDec}" style="${style2}">${text}</span>`;
}

function filler_object(json: any): string {
  let style = '';
  const { flex } = json;
  
  let fl = '';
  if (flex > 3) {
    style += `-webkit-box-flex:${flex};flex-grow:${flex};`;
  } else {
    fl = (flex >= 0) ? `fl${flex}` : '';
  }
  
  return `<div class="mdBxFiller ${fl}" style="${style}"></div>`;
}

function spacer_object(json: any): string {
  const { size } = json;
  let sizeClass = (!size || size === '') ? 'md' : size;
  
  if (sizeClass.indexOf("px") >= 0) {
    sizeClass = '';
  } else {
    sizeClass = 'spc' + upperalldigit(sizeClass);
  }
  
  return `<div class="mdBxSpacer ${sizeClass} fl0"></div>`;
}

function separator_object(layout: string, json: any): string {
  let style = '';
  const { margin, color } = json;

  let exmgn = '';
  if (margin && margin.indexOf("px") >= 0) {
    style += (layout === 'vertical') ? `margin-top:${margin};` : `margin-left:${margin};`;
    exmgn = '';
  } else {
    exmgn = (margin) ? 'ExMgnT' + upperalldigit(margin) : '';
  }
  
  if (color) {
    style += `border-color:${color} !important;`;
  }

  return `<div class="fl0 MdSep ${exmgn}" style="${style}"></div>`;
}

function carousel_struc(): string {
  return `<div class="LySlider"><div class="lyInner"><!-- inner --></div></div>`;
}

function bubble_struc(json: any): string {
  const { size, direction } = json;
  const sizeClass = (!size || size === '') ? 'medium' : size;
  const directionClass = (!direction || direction === '') ? 'ltr' : direction;
  const sizeUpperCase = upper2digit(sizeClass);

  return `<div class="lyItem Ly${sizeUpperCase}"><div class="T1 fx${directionClass.toUpperCase()}" dir="${directionClass}"><!-- header --><!-- hero --><!-- body --><!-- footer --></div></div>`;
}

function hero_struc(json: any): string {
  const { styles } = json;
  let backgroundColor = '';
  if (styles?.hero?.backgroundColor) {
    backgroundColor = `background-color:${styles.hero.backgroundColor}`;
  }
  return `<div class="t1Hero" style="${backgroundColor}"><!-- inner --></div>`;
}

function header_struc(json: any): string {
  const { styles } = json;
  let backgroundColor = '';
  if (styles?.header?.backgroundColor) {
    backgroundColor = `background-color:${styles.header.backgroundColor}`;
  }
  return `<div class="t1Header" style="${backgroundColor}"><!-- inner --></div>`;
}

function body_struc(json: any): string {
  const { footer, styles } = json;
  let backgroundColor = '';
  if (styles?.body?.backgroundColor) {
    backgroundColor = `background-color:${styles.body.backgroundColor}`;
  }
  const ExHasFooter = footer ? 'ExHasFooter' : '';
  return `<div class="t1Body ${ExHasFooter}" style="${backgroundColor}"><!-- inner --></div>`;
}

function footer_struc(json: any): string {
  const { styles } = json;
  let backgroundColor = '';
  if (styles?.footer?.backgroundColor) {
    backgroundColor = `background-color:${styles.footer.backgroundColor}`;
  }
  return `<div class="t1Footer" style="${backgroundColor}"><!-- inner --></div>`;
}

function upper1digit(str: string): string {
  return str.charAt(0).toUpperCase();
}

function upper2digit(str: string): string {
  return str.charAt(0).toUpperCase() + str.substring(1, 2);
}

function upperalldigit(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// Export for global use
if (typeof window !== 'undefined') {
  (window as any).flex2html = flex2html;
}

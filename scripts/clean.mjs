// 업종 비교 때 쓴 정리 함수(v1). 묶임 판정 전후 비교에서만 쓴다.
export function clean(text) {
  return text
    .replace(/\[([^\]]*)\]\((https?:[^)]*)\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\[(\d+)\]/g, '')
    .replace(/\*\*/g, '');
}

export function indexByValue<T extends { value: string }>(arry: T[]): Record<string, T> {
  return arry.reduce((obj: Record<string, T>, item: T) => {
    obj[item.value] = item;

    return obj;
  }, {});
}

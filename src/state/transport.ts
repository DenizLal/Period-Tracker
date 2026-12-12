export const mobile = false;
export const requestDiary = (options?: RequestInit) => fetch('/api/account', options);
export const prepareSave = async (_name: string, value: string) => value;
export const prepareLoad = async (_name: string, value: string) => value;

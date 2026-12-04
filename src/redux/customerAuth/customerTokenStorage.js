const CUSTOMER_TOKEN_KEY = "customerToken";

export const readCustomerToken = () =>
  window.localStorage.getItem(CUSTOMER_TOKEN_KEY) ||
  window.sessionStorage.getItem(CUSTOMER_TOKEN_KEY) ||
  null;

export const writeCustomerToken = (token, remember = true) => {
  const preferredStorage = remember ? window.localStorage : window.sessionStorage;
  const otherStorage = remember ? window.sessionStorage : window.localStorage;
  preferredStorage.setItem(CUSTOMER_TOKEN_KEY, token);
  otherStorage.removeItem(CUSTOMER_TOKEN_KEY);
};

export const clearCustomerToken = () => {
  window.localStorage.removeItem(CUSTOMER_TOKEN_KEY);
  window.sessionStorage.removeItem(CUSTOMER_TOKEN_KEY);
};

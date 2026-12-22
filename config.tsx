import { formatPrice } from "./src/utils/helper";

export const API_ACTION = {
  AUTHENTICATION: {
    LOGIN: "/auth/login",
    GET_CURRENT_USER: "/auth/me",
  },
  PLATFORM: {
    ADD_VOUCHER: "/promos/create",
  },
};

export const MESSAGE = {
  LOGIN_FAILED: "Invalid email or password. Please try again.",
  UNAUTHORIZED: "Your session has expired. Please log in again.",
  FORBIDDEN: "Only platform administrators can create vouchers.",

  REQUIRED: "This field is required",
  INVALID_EMAIL: "Please enter a valid email address",
  INVALID_NUMBER: "Please enter a valid number",
  MIN_LENGTH: (min: number) => `Minimum length is ${min} characters`,
  MAX_LENGTH: (max: number) => `Maximum length is ${max} characters`,
  MIN_VALUE: (min: number) => `Minimum value is ${min}`,
  MAX_VALUE: (max: number) => `Maximum value is ${max}`,
  MIN_PRICE: (min: number) => `Minimum price is ${formatPrice(min)}`,
  MAX_PRICE: (max: number) => `Maximum price is ${formatPrice(max)}`,

  START_DATE_IN_THE_PAST: "Start date can't be in the past",
  END_DATE_BEFORE_START_DATE: "End date can't be before the start date",
  VOUCHER_TIME_ZONE: "Dates use Western Indonesia Time (WIB).",

  ADD_VOUCHER_MAX_PRICE:
    "Discount amount can't be more than the minimum payment",
  SHIPPING_TIER_ORDER: "Minimum subtotal must exceed the previous tier.",
  VOUCHER_STACKABLE: "Can be combined with other vouchers",
  ADD_VOUCHER_CONFIRMATION: (name: string, stock: number) =>
    `Create “${name}” in production with a stock of ${stock}?`,
  DISCARD_VOUCHER_CONFIRMATION: "Clear all voucher details?",
  ADD_VOUCHER_FAILED: "Failed to add voucher.",
  ADD_VOUCHER_SUCCESS: "Voucher added successfully.",
  PROFILE_CHECK_FAILED:
    "Could not verify your admin account. Please try again.",
  ADD_VOUCHER_UNCONFIRMED:
    "Save not confirmed. Check existing vouchers before retrying.",
};

export const MODAL_TITLE = {
  LOGIN_FAILED: "Login Failed",
  FORBIDDEN: "Access Denied",
  SUCCESS: "Success",
  FAILED: "Failed",
  ADD_VOUCHER: "Add Platform Voucher",
  DISCARD_CHANGES: "Discard changes?",
};

export const INIT_FIELD = {
  inputText: {
    value: "",
    statusErr: false,
    message: "",
  },
};

export const DEFAULT_VALUE = {
  AUTHENTICATION: {
    EMAIL_MAX_LENGTH: 50,
    PASSWORD_MIN_LENGTH: 8,
    PASSWORD_MAX_LENGTH: 50,
  },
  ADD_VOUCHER: {
    NAME_MAX_LENGTH: 30,
    MIN_AMOUNT: 1,
    MAX_AMOUNT: 100_000_000,
    MIN_PERCENT: 1,
    MAX_PERCENT: 100,
    MIN_VOUCHER_AMOUNT: 1,
    MAX_VOUCHER_AMOUNT: 1_000,
  },
};

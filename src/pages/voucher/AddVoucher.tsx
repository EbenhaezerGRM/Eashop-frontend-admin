import { useState } from "react";
import {
  API_ACTION,
  DEFAULT_VALUE,
  INIT_FIELD,
  MESSAGE,
  MODAL_TITLE,
} from "../../../config";
import { api } from "../../api";
import {
  Button,
  CheckButton,
  InputCurrency,
  InputDateTime,
  InputSelect,
  InputText,
} from "../../components/custom";
import { useModal } from "../../contexts/ModalContext";
import { getTodayString } from "../../utils/helper";
import {
  validateRequired,
  validateValue,
  validateLength,
  type FormField,
} from "../../utils/validation";

const limits = DEFAULT_VALUE.ADD_VOUCHER;
const voucherOptions = [
  { label: "Free Shipping", value: "shipping" },
  { label: "Discount Amount (Rp)", value: "fixed" },
  { label: "Discount Percentage (%)", value: "percent" },
];

type Props = { token: string; exit: () => void };

function createField(value = ""): FormField {
  return { ...INIT_FIELD.inputText, value };
}

function createForm() {
  return {
    name: createField(),
    type: createField(),
    minPayment: createField(),
    discountAmount: createField(),
    discountPercent: createField(),
    maxDiscount: createField(),
    voucherAmount: createField(),
    startDate: createField(),
    endDate: createField(),
  };
}

function createTier() {
  return {
    minimumSubtotal: createField(),
    maximumShippingDiscount: createField(),
  };
}

type VoucherForm = ReturnType<typeof createForm>;
type ShippingTier = ReturnType<typeof createTier>;

const priceLimits = { min: limits.MIN_AMOUNT, max: limits.MAX_AMOUNT };

function validatePrice(input: FormField) {
  return validateValue(validateRequired(input), {
    ...priceLimits,
    type: "price",
  });
}

function validateTiers(tiers: ShippingTier[]) {
  return tiers.map((row, index) => {
    const minimumSubtotal = validatePrice(row.minimumSubtotal);
    const previous = tiers[index - 1];
    const outOfOrder =
      previous &&
      !minimumSubtotal.statusErr &&
      Number(minimumSubtotal.value) <= Number(previous.minimumSubtotal.value);
    return {
      minimumSubtotal: outOfOrder
        ? {
            ...minimumSubtotal,
            statusErr: true,
            message: MESSAGE.SHIPPING_TIER_ORDER,
          }
        : minimumSubtotal,
      maximumShippingDiscount: validatePrice(row.maximumShippingDiscount),
    };
  });
}

function validateForm(form: VoucherForm) {
  const next = { ...form };
  for (const key of Object.keys(next) as (keyof VoucherForm)[]) {
    next[key] = createField(form[key].value);
  }
  next.name = validateLength(validateRequired(form.name), {
    max: limits.NAME_MAX_LENGTH,
  });
  next.type = validateRequired(form.type);
  if (next.type.statusErr) return next;

  next.voucherAmount = validateValue(validateRequired(form.voucherAmount), {
    min: limits.MIN_VOUCHER_AMOUNT,
    max: limits.MAX_VOUCHER_AMOUNT,
  });
  next.startDate = validateRequired(form.startDate);
  next.endDate = validateRequired(form.endDate);
  if (!next.startDate.statusErr && next.startDate.value < getTodayString()) {
    next.startDate = {
      ...next.startDate,
      statusErr: true,
      message: MESSAGE.START_DATE_IN_THE_PAST,
    };
  }
  if (
    !next.startDate.statusErr &&
    !next.endDate.statusErr &&
    next.endDate.value < next.startDate.value
  ) {
    next.endDate = {
      ...next.endDate,
      statusErr: true,
      message: MESSAGE.END_DATE_BEFORE_START_DATE,
    };
  }

  if (form.type.value === "shipping") return next;
  next.minPayment = validatePrice(form.minPayment);
  if (form.type.value === "percent") {
    next.discountPercent = validateValue(
      validateRequired(form.discountPercent),
      {
        min: limits.MIN_PERCENT,
        max: limits.MAX_PERCENT,
      },
    );
    next.maxDiscount = validatePrice(form.maxDiscount);
  } else {
    next.discountAmount = validatePrice(form.discountAmount);
    if (
      !next.discountAmount.statusErr &&
      !next.minPayment.statusErr &&
      Number(next.discountAmount.value) > Number(next.minPayment.value)
    ) {
      next.discountAmount = {
        ...next.discountAmount,
        statusErr: true,
        message: MESSAGE.ADD_VOUCHER_MAX_PRICE,
      };
    }
  }
  return next;
}

function buildPayload(
  form: VoucherForm,
  tiers: ShippingTier[],
  isStackable: boolean,
) {
  const common = {
    name: form.name.value.trim(),
    source: "PLATFORM",
    sellerId: null,
    stock: Number(form.voucherAmount.value),
    isStackable,
    startsAt: new Date(
      form.startDate.value + "T00:00:00.000+07:00",
    ).toISOString(),
    endsAt: new Date(form.endDate.value + "T23:59:59.999+07:00").toISOString(),
  };
  if (form.type.value === "shipping") {
    const shippingDiscountTiers = tiers.map((row) => ({
      minimumSubtotal: Number(row.minimumSubtotal.value),
      maximumShippingDiscount: Number(row.maximumShippingDiscount.value),
    }));

    const first = shippingDiscountTiers[0];
    return {
      ...common,
      voucherType: "FREE_SHIPPING",
      discountType: "FIXED",
      minimumPurchase: first.minimumSubtotal,
      discountValue: first.maximumShippingDiscount,
      maximumDiscount: null,
      shippingDiscountTiers,
    };
  }
  const percent = form.type.value === "percent";
  return {
    ...common,
    voucherType: "DISCOUNT",
    discountType: percent ? "PERCENTAGE" : "FIXED",
    minimumPurchase: Number(form.minPayment.value),
    discountValue: Number(
      percent ? form.discountPercent.value : form.discountAmount.value,
    ),
    maximumDiscount: percent ? Number(form.maxDiscount.value) : null,
    shippingDiscountTiers: null,
  };
}

function inputProps(name: string, input: FormField) {
  return {
    name,
    value: input.value,
    error: input.statusErr,
    errorMessage: input.message,
    mandatory: true,
  };
}

function ShippingTiers({
  tiers,
  onChange,
}: {
  tiers: ShippingTier[];
  onChange: (tiers: ShippingTier[]) => void;
}) {
  function updateField(index: number, key: keyof ShippingTier, value: string) {
    onChange(
      tiers.map((row, i) =>
        i === index ? { ...row, [key]: createField(value) } : row,
      ),
    );
  }
  return (
    <>
      {tiers.map((row, i) => (
        <div key={i} className="rounded-xl border border-button p-4 space-y-3">
          <div className="flex items-center justify-between">
            <strong className="text-sm">Shipping tier {i + 1}</strong>
            {tiers.length > 1 && (
              <Button
                variant="text"
                onClick={() => onChange(tiers.filter((_, j) => j !== i))}
              >
                Remove
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <InputCurrency
              label="Minimum Subtotal"
              {...inputProps("minimumSubtotal" + i, row.minimumSubtotal)}
              {...priceLimits}
              onValueChange={(value) =>
                updateField(i, "minimumSubtotal", value)
              }
            />
            <InputCurrency
              label="Maximum Shipping Discount"
              {...inputProps(
                "maximumShippingDiscount" + i,
                row.maximumShippingDiscount,
              )}
              {...priceLimits}
              onValueChange={(value) =>
                updateField(i, "maximumShippingDiscount", value)
              }
            />
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        fullWidth
        onClick={() => onChange([...tiers, createTier()])}
      >
        + Add Shipping Tier
      </Button>
    </>
  );
}

export default function AddVoucher({ token, exit }: Props) {
  const {
    handleOpenModalAlert,
    handleOpenModalConfirm,
    handleCloseModalConfirm,
    handleStartLoading,
    handleStopLoading,
  } = useModal();
  const [form, setForm] = useState(createForm);
  const [tiers, setTiers] = useState(() => [createTier()]);
  const [isStackable, setStackable] = useState(true);
  const [isLoading, setLoading] = useState(false);
  const type = form.type.value;

  function resetForm() {
    setForm(createForm());
    setTiers([createTier()]);
    setStackable(true);
  }

  function updateField(key: keyof VoucherForm, value: string) {
    if (
      (key === "voucherAmount" || key === "discountPercent") &&
      !/^\d*$/.test(value)
    )
      return;
    setForm((prev) => ({ ...prev, [key]: createField(value) }));
  }

  function getFieldProps(key: keyof VoucherForm) {
    return {
      ...inputProps(key, form[key]),
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
      ) => updateField(key, event.target.value),
    };
  }

  function getCurrencyProps(
    key: "minPayment" | "discountAmount" | "maxDiscount",
  ) {
    return {
      ...inputProps(key, form[key]),
      ...priceLimits,
      onValueChange: (value: string) => updateField(key, value),
    };
  }

  async function saveVoucher(payload: ReturnType<typeof buildPayload>) {
    handleCloseModalConfirm();
    setLoading(true);
    handleStartLoading();
    let createRequested = false;
    try {
      const profile = await api(
        API_ACTION.AUTHENTICATION.GET_CURRENT_USER,
        undefined,
        token,
      );
      if (profile?.role !== "ADMIN") {
        exit();
        handleOpenModalAlert({
          title: MODAL_TITLE.FORBIDDEN,
          message: MESSAGE.FORBIDDEN,
        });
        return;
      }
      createRequested = true;
      await api(API_ACTION.PLATFORM.ADD_VOUCHER, payload, token);
      resetForm();
      handleOpenModalAlert({
        title: MODAL_TITLE.SUCCESS,
        message: MESSAGE.ADD_VOUCHER_SUCCESS,
      });
    } catch (error: unknown) {
      const status =
        error instanceof Error && "status" in error ? Number(error.status) : 0;
      let message = createRequested
        ? MESSAGE.ADD_VOUCHER_UNCONFIRMED
        : MESSAGE.PROFILE_CHECK_FAILED;
      if (status === 401 || status === 403) {
        exit();
        message = status === 401 ? MESSAGE.UNAUTHORIZED : MESSAGE.FORBIDDEN;
      } else if (status >= 400 && status < 500) {
        message =
          error instanceof Error && error.message
            ? error.message
            : MESSAGE.ADD_VOUCHER_FAILED;
      }
      handleOpenModalAlert({ title: MODAL_TITLE.FAILED, message });
    } finally {
      setLoading(false);
      handleStopLoading();
    }
  }

  function handleSubmit() {
    if (isLoading) return;
    const validatedForm = validateForm(form);
    setForm(validatedForm);
    const validatedTiers = type === "shipping" ? validateTiers(tiers) : [];
    if (type === "shipping") setTiers(validatedTiers);
    const invalidTier = validatedTiers.some(
      (row) =>
        row.minimumSubtotal.statusErr || row.maximumShippingDiscount.statusErr,
    );
    if (
      invalidTier ||
      Object.values(validatedForm).some((input) => input.statusErr)
    )
      return;
    const payload = buildPayload(validatedForm, validatedTiers, isStackable);
    handleOpenModalConfirm({
      title: MODAL_TITLE.ADD_VOUCHER,
      message: MESSAGE.ADD_VOUCHER_CONFIRMATION(payload.name, payload.stock),
      onConfirm: () => saveVoucher(payload),
    });
  }

  function handleCancel() {
    handleOpenModalConfirm({
      title: MODAL_TITLE.DISCARD_CHANGES,
      message: MESSAGE.DISCARD_VOUCHER_CONFIRMATION,
      onConfirm: () => {
        handleCloseModalConfirm();
        resetForm();
      },
    });
  }

  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-xl py-10">
      <h1 className="mt-4 text-2xl font-bold text-primary-text">
        {MODAL_TITLE.ADD_VOUCHER}
      </h1>
      <div className="mt-6 space-y-5">
        <InputText
          label="Voucher Name"
          {...getFieldProps("name")}
          maxLength={limits.NAME_MAX_LENGTH}
        />
        <InputSelect
          label="Voucher Type"
          placeholder="Select voucher type"
          options={voucherOptions}
          {...getFieldProps("type")}
        />
        {type && (
          <>
            {type === "shipping" ? (
              <ShippingTiers tiers={tiers} onChange={setTiers} />
            ) : (
              <InputCurrency
                label="Minimum Payment"
                {...getCurrencyProps("minPayment")}
              />
            )}
            {type === "fixed" && (
              <InputCurrency
                label="Discount Amount"
                {...getCurrencyProps("discountAmount")}
              />
            )}
            {type === "percent" && (
              <>
                <InputText
                  label="Discount Percent (%)"
                  {...getFieldProps("discountPercent")}
                  maxLength={String(limits.MAX_PERCENT).length}
                  inputMode="numeric"
                />
                <InputCurrency
                  label="Maximum Discount"
                  {...getCurrencyProps("maxDiscount")}
                />
              </>
            )}
            <InputText
              label="Voucher Amount"
              {...getFieldProps("voucherAmount")}
              maxLength={String(limits.MAX_VOUCHER_AMOUNT).length}
              inputMode="numeric"
            />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <InputDateTime
                label="Start Date"
                type="date"
                {...getFieldProps("startDate")}
                minDate={getTodayString()}
              />
              <InputDateTime
                label="End Date"
                type="date"
                {...getFieldProps("endDate")}
                minDate={form.startDate.value || getTodayString()}
              />
            </div>
            <p className="text-xs text-primary-text/70">
              {MESSAGE.VOUCHER_TIME_ZONE}
            </p>
            <CheckButton
              id="stack"
              label={MESSAGE.VOUCHER_STACKABLE}
              checked={isStackable}
              onChange={(e) => setStackable(e.target.checked)}
            />
          </>
        )}
        <Button
          variant="bold"
          fullWidth
          disabled={isLoading}
          onClick={handleSubmit}
        >
          {isLoading ? "Saving..." : "Add Voucher"}
        </Button>
        <Button
          variant="primary"
          fullWidth
          disabled={isLoading}
          onClick={handleCancel}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

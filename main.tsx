import { useState, type ChangeEvent, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { Button, InputText } from "./src/components/custom";
import { ModalProvider, useModal } from "./src/contexts/ModalContext";
import {
  validateEmail,
  validateRequired,
  validateLength,
  type FormField,
} from "./src/utils/validation";
import {
  INIT_FIELD,
  DEFAULT_VALUE,
  API_ACTION,
  MESSAGE,
  MODAL_TITLE,
} from "./config";
import { api } from "./src/api";
import { useAdminSession } from "./src/hooks/useAdminSession";
import AddVoucher from "./src/pages/voucher/AddVoucher";
import "./style.css";

interface LoginForm {
  email: FormField;
  password: FormField;
}

function App() {
  const {
    token,
    isAuthenticated,
    isAuthLoading,
    isAuthError,
    handleLoginSuccess,
    handleLogout,
  } = useAdminSession();

  const { handleOpenModalAlert, handleStartLoading, handleStopLoading } =
    useModal();

  const [isLoading, setIsLoading] = useState(false);

  const [form, setForm] = useState<LoginForm>({
    email: { ...INIT_FIELD.inputText },
    password: { ...INIT_FIELD.inputText },
  });

  const handleChangeForm = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: {
        ...prev[name as keyof LoginForm],
        value,
        statusErr: false,
        message: "",
      },
    }));
  };

  const resetForm = () => {
    setForm({
      email: { ...INIT_FIELD.inputText },
      password: { ...INIT_FIELD.inputText },
    });
  };

  const validateForm = () => {
    const newForm = { ...form };
    let isValid = true;

    newForm.email = validateEmail({
      ...newForm.email,
      value: newForm.email.value.trim(),
    });

    if (newForm.email.statusErr) {
      isValid = false;
    }

    newForm.password = validateRequired(newForm.password);

    if (!newForm.password.statusErr) {
      newForm.password = validateLength(newForm.password, {
        min: DEFAULT_VALUE.AUTHENTICATION.PASSWORD_MIN_LENGTH,
        max: DEFAULT_VALUE.AUTHENTICATION.PASSWORD_MAX_LENGTH,
      });
    }

    if (newForm.password.statusErr) {
      isValid = false;
    }

    setForm(newForm);

    return {
      isValid,
      form: newForm,
    };
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading) {
      return;
    }

    const { isValid, form: validatedForm } = validateForm();

    if (!isValid) {
      return;
    }

    try {
      setIsLoading(true);
      handleStartLoading();

      const payload = {
        email: validatedForm.email.value.trim(),
        password: validatedForm.password.value,
      };

      const response = await api(API_ACTION.AUTHENTICATION.LOGIN, payload);

      if (!response?.accessToken) {
        handleOpenModalAlert({
          title: MODAL_TITLE.LOGIN_FAILED,
          message: MESSAGE.LOGIN_FAILED,
        });

        return;
      }

      if (response.user?.role !== "ADMIN") {
        handleOpenModalAlert({
          title: MODAL_TITLE.FORBIDDEN,
          message: MESSAGE.FORBIDDEN,
        });

        return;
      }

      handleLoginSuccess(response.accessToken, response.user);

      resetForm();
    } catch (error: unknown) {
      const status =
        error instanceof Error && "status" in error
          ? Number(error.status)
          : null;

      handleOpenModalAlert({
        title: MODAL_TITLE.LOGIN_FAILED,
        message:
          status === 401 ? MESSAGE.LOGIN_FAILED : MESSAGE.PROFILE_CHECK_FAILED,
      });
    } finally {
      setIsLoading(false);
      handleStopLoading();
    }
  };

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <img src="/favicon.svg" alt="Eashop" className="h-24 w-auto" />

          <p className="text-sm text-primary-text/60">
            Checking authentication...
          </p>
        </div>
      </div>
    );
  }

  if (isAuthError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="flex w-full max-w-sm flex-col items-center gap-5 text-center">
          <img src="/favicon.svg" alt="Eashop" className="h-24 w-auto" />

          <p className="text-sm text-primary-text">
            {MESSAGE.PROFILE_CHECK_FAILED}
          </p>

          <Button
            variant="bold"
            fullWidth
            onClick={() => window.location.reload()}
          >
            Try Again
          </Button>

          <Button variant="outline" fullWidth onClick={handleLogout}>
            Logout
          </Button>
        </div>
      </div>
    );
  }

  if (isAuthenticated && token) {
    return (
      <>
        <header className="border-b border-button bg-background">
          <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-2 sm:px-0">
            <img src="/favicon.svg" alt="Eashop" className="h-12 w-auto" />

            <span className="mr-auto text-sm font-medium">Platform Admin</span>

            <Button variant="text" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </header>

        <AddVoucher token={token} exit={handleLogout} />
      </>
    );
  }

  return (
    <main
      className="flex min-h-screen items-center justify-center bg-cover bg-center px-6 py-10"
      style={{
        backgroundImage: "url(/lowPolyBg.svg)",
      }}
    >
      <form
        noValidate
        onSubmit={handleLogin}
        className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl sm:p-10"
      >
        <div className="mb-6 text-center">
          <img
            src="/favicon.svg"
            alt="Eashop"
            className="mx-auto h-35 w-auto"
          />

          <h1 className="mt-2 font-semibold text-primary-text">
            Platform Admin
          </h1>
        </div>

        <div className="space-y-4">
          <InputText
            name="email"
            label="Email"
            type="email"
            autoComplete="username"
            value={form.email.value}
            error={form.email.statusErr}
            errorMessage={form.email.message}
            onChange={handleChangeForm}
            maxLength={DEFAULT_VALUE.AUTHENTICATION.EMAIL_MAX_LENGTH}
            mandatory
          />

          <InputText
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={form.password.value}
            error={form.password.statusErr}
            errorMessage={form.password.message}
            onChange={handleChangeForm}
            maxLength={DEFAULT_VALUE.AUTHENTICATION.PASSWORD_MAX_LENGTH}
            mandatory
          />
        </div>

        <Button
          type="submit"
          variant="bold"
          fullWidth
          disabled={isLoading}
          className="mt-8"
        >
          {isLoading ? "Logging in..." : "Login"}
        </Button>
      </form>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <ModalProvider>
    <App />
  </ModalProvider>,
);

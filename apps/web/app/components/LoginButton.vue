<!--
  LoginButton — Authentication entry point (E03-01 / E03-03).

  Renders a "Connect" button that opens a modal with two login options:
    1. Email OTP (for non-crypto users → embedded wallet auto-created)
    2. External wallet (MetaMask, Rabby, etc. → SIWE flow)

  Design direction: Institutional Fintech
    - Clean modal with clear separation between login methods
    - Trust signals (Privy-powered, Avalanche network indicator)
    - No crypto jargon in the email flow — just "Sign in with email"
-->
<script setup lang="ts">
const { sendEmailCode, loginWithEmailCode, emailLoginStep, authError, loginWithWallet, isLoading } =
  useAuth();
const { isLoginModalOpen, consumePendingRedirect } = useLoginModal();

const emailInput = ref("");
const codeInput = ref("");

/** Open the login modal (can be triggered via button click or useAuthGuard). */
function open() {
  isLoginModalOpen.value = true;
  emailInput.value = "";
  codeInput.value = "";
}

/**
 * Handle post-login redirect if a pending route was set by useAuthGuard.
 */
async function handlePostLoginRedirect(): Promise<void> {
  const redirectTo = consumePendingRedirect();
  if (redirectTo) {
    await navigateTo(redirectTo);
  }
}

/** Handle email form submission — sends OTP. */
async function handleSendCode() {
  if (!emailInput.value) return;
  await sendEmailCode(emailInput.value);
}

/** Handle code form submission — verifies OTP and logs in. */
async function handleVerifyCode() {
  if (!codeInput.value) return;
  const success = await loginWithEmailCode(codeInput.value);
  if (success) {
    isLoginModalOpen.value = false;
    await handlePostLoginRedirect();
  }
}

/** Handle external wallet login (MetaMask, Rabby, etc.). */
async function handleWalletLogin() {
  const ethereum = (window as unknown as Record<string, unknown>).ethereum as
    | { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> }
    | undefined;

  if (!ethereum) {
    // No injected wallet found — could add WalletConnect here later
    return;
  }

  const success = await loginWithWallet(ethereum);
  if (success) {
    isLoginModalOpen.value = false;
    await handlePostLoginRedirect();
  }
}

/** Whether the browser has an injected wallet (MetaMask, Rabby, etc.). */
const hasInjectedWallet = ref(false);
onMounted(() => {
  hasInjectedWallet.value = !!(window as unknown as Record<string, unknown>).ethereum;
});

defineExpose({ open });
</script>

<template>
  <div>
    <UButton
      label="Connect"
      icon="i-lucide-log-in"
      variant="outline"
      size="sm"
      :loading="isLoading"
      @click="open"
    />

    <UModal v-model:open="isLoginModalOpen">
      <template #content>
        <div class="p-6 space-y-6">
          <!-- Header -->
          <div class="text-center">
            <h2 class="text-lg font-semibold text-highlighted">
              Sign in to Rebond
            </h2>
            <p class="text-sm text-muted mt-1">
              Access the renewable bond transparency platform
            </p>
          </div>

          <!-- Error display -->
          <div
            v-if="authError"
            class="rounded-md bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-400"
          >
            {{ authError }}
          </div>

          <!-- Email OTP flow -->
          <div class="space-y-3">
            <p class="text-sm font-medium">
              Sign in with email
            </p>

            <!-- Step 1: Enter email -->
            <form
              v-if="emailLoginStep === 'idle' || emailLoginStep === 'sending-code' || emailLoginStep === 'error'"
              class="flex gap-2"
              @submit.prevent="handleSendCode"
            >
              <UInput
                v-model="emailInput"
                type="email"
                placeholder="you@company.com"
                required
                class="flex-1"
                :disabled="emailLoginStep === 'sending-code'"
              />
              <UButton
                type="submit"
                label="Send code"
                :loading="emailLoginStep === 'sending-code'"
                :disabled="!emailInput"
              />
            </form>

            <!-- Step 2: Enter OTP code -->
            <form
              v-else-if="emailLoginStep === 'awaiting-code' || emailLoginStep === 'verifying'"
              class="space-y-3"
              @submit.prevent="handleVerifyCode"
            >
              <p class="text-xs text-muted">
                We sent a verification code to <strong>{{ emailInput }}</strong>
              </p>
              <div class="flex gap-2">
                <UInput
                  v-model="codeInput"
                  type="text"
                  inputmode="numeric"
                  placeholder="Enter 6-digit code"
                  required
                  class="flex-1"
                  :disabled="emailLoginStep === 'verifying'"
                />
                <UButton
                  type="submit"
                  label="Verify"
                  :loading="emailLoginStep === 'verifying'"
                  :disabled="!codeInput"
                />
              </div>
            </form>
          </div>

          <!-- Separator -->
          <div class="flex items-center gap-3">
            <div class="flex-1 border-t border-neutral-200 dark:border-neutral-800" />
            <span class="text-xs text-muted">or</span>
            <div class="flex-1 border-t border-neutral-200 dark:border-neutral-800" />
          </div>

          <!-- Wallet login -->
          <UButton
            label="Connect wallet"
            icon="i-lucide-wallet"
            variant="outline"
            color="neutral"
            block
            :disabled="!hasInjectedWallet"
            @click="handleWalletLogin"
          />
          <p v-if="!hasInjectedWallet" class="text-xs text-muted text-center">
            No browser wallet detected. Install MetaMask or Rabby to connect.
          </p>

          <!-- Trust footer -->
          <p class="text-xs text-muted text-center pt-2 border-t border-neutral-200 dark:border-neutral-800">
            Secured by Privy · Avalanche C-Chain
          </p>
        </div>
      </template>
    </UModal>
  </div>
</template>

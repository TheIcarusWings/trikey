import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { ActionNotice } from '@/components/action-notice';
import { AppButton } from '@/components/app-button';
import { ModeSwitcher } from '@/components/mode-switcher';
import { ListGroup, SectionLabel, SettingsRow } from '@/components/panels';
import { Screen } from '@/components/screen';
import { SelfTestRow } from '@/components/self-test-row';
import { Segmented } from '@/components/segmented';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { CAN_CHECK_FOR_UPDATES, UpdateCheck } from '@/components/update-check';
import {
  SEVERAL_WALLETS,
  formatSats,
  serverHost,
  severalWalletsSetting,
  useWallet,
  useWalletService,
  walletsSettingsRows,
  type GuardianStatus,
  type ThemePreference,
} from '@/data';
import { ANDROID_VARIANT } from '@/lib/android-variant';
import { appDisplayName } from '@/lib/app-name';
import { IS_TEST_BUILD } from '@/lib/build-channel';
import { donationAddress } from '@/lib/donation';
import { featureOn, previewOnUntil } from '@/lib/features';
import { IS_IOS, pick } from '@/lib/platform';
import { useAction } from '@/lib/use-action';

const THEME_LABEL: Record<ThemePreference, string> = {
  system: pick('System', 'System default'),
  light: 'Light',
  dark: 'Dark',
};

/** The Savings row's value: its balance once it exists, else whether it can be set up. */
function savingsSummary(state: ReturnType<typeof useWallet>): string {
  const s = state.savings;
  if (s.status === 'active') return `${formatSats(s.balanceSats)} sats`;
  if (s.status === 'guardian-update') return 'Update guardian';
  return 'Off';
}

/** The one-word state of silent payments for the Settings list. */
function silentPaymentsSummary(state: ReturnType<typeof useWallet>): { text: string; dot?: 'good' | 'warn' | 'bad' } {
  const sp = state.silentPayments;
  if (state.mode === 'recoveryKey' || sp.support === 'send_only') return { text: 'Send only' };
  if (!sp.setUp || !sp.receiving) return { text: 'Off' };
  if (sp.scan.state === 'needs_node_rpc' && sp.scan.source !== 'local') return { text: 'Receiving paused', dot: 'bad' };
  if (sp.scan.state === 'unreachable' || sp.scan.state === 'error' || sp.scan.state === 'unsupported') return { text: 'Not scanning', dot: 'bad' };
  return { text: 'On', dot: 'good' };
}

export default function SettingsScreen() {
  const router = useRouter();
  const wallet = useWalletService();
  const state = useWallet();
  const rk = state.mode === 'recoveryKey';
  // Several wallets: the toggle wherever the wallet can have others; the list and "Add a wallet" only while it is on.
  const walletRows = walletsSettingsRows(state);
  const silentValue = silentPaymentsSummary(state);
  // Recovery Key mode has no descriptor to export (getWalletDetails gives null there).
  const hasWalletDetails = !rk;

  return (
    <Screen title="Settings" backLabel="Home" gap={pick(12, 0)}>
      <SectionLabel first>App</SectionLabel>
      <ListGroup>
        <SettingsRow title="Appearance" value={THEME_LABEL[state.theme]} onPress={() => router.push('/settings/appearance')} />
        <SettingsRow title="Show amounts in" value={state.unit === 'btc' ? 'BTC' : 'sats'} onPress={() => router.push('/settings/units')} />
      </ListGroup>

      {walletRows.toggle && state.wallets && (featureOn('several-wallets') || state.wallets.list.length > 1) ? (
        <>
          <SectionLabel>Wallets</SectionLabel>
          <ListGroup>
            <SeveralWalletsRow />
            {walletRows.wallets ? (
              <SettingsRow
                title="Wallets"
                value={state.wallets.list.length > 1 ? `${state.wallets.current.name} of ${state.wallets.list.length}` : state.wallets.current.name}
                subtitle="Each with its own hardware wallet"
                onPress={() => router.push('/settings/wallets')}
                accessibilityHint="This phone's wallets, and adding one"
              />
            ) : null}
          </ListGroup>
        </>
      ) : null}

      <SectionLabel>Payments</SectionLabel>
      <ListGroup>
        {featureOn('silent-payments') || state.silentPayments.setUp ? (
        <SettingsRow
          title="Silent payments"
          value={silentValue.text}
          dot={silentValue.dot}
          onPress={() => router.push('/settings/silent-payments')}
          accessibilityHint="Your reusable address, scanning and the helper coin"
        />
        ) : null}
        {!rk && state.savings.status !== 'not-available' && (featureOn('savings') || state.savings.status === 'active' || !!state.savings.creating) ? (
          <SettingsRow
            title="Savings"
            value={savingsSummary(state)}
            subtitle="Money your phone and guardian can't move"
            onPress={() => router.push('/savings')}
            accessibilityHint="A second wallet that needs your hardware wallet or your Recovery Key"
          />
        ) : null}
      </ListGroup>

      {rk ? (
        <>
          <SectionLabel>Chain data</SectionLabel>
          <ListGroup>
            <SettingsRow
              title="Chain server"
              value={state.recoveryKey.server.isDefault ? pick(`${serverHost(state.recoveryKey.server.url)} (${state.backing === 'simulator' ? 'simulated' : 'public'})`, `${serverHost(state.recoveryKey.server.url)}, ${state.backing === 'simulator' ? 'simulated' : 'public'}`) : serverHost(state.recoveryKey.server.url)}
              onPress={() => router.push('/settings/server')}
              accessibilityHint="Choose where Trikey reads the chain"
            />
          </ListGroup>
        </>
      ) : null}

      {hasWalletDetails ? (
        <>
          <SectionLabel>Advanced</SectionLabel>
          <ListGroup>
            <SettingsRow title="Wallet details" subtitle="To recover in another wallet" onPress={() => router.push('/settings/wallet-details')} />
            {state.hardware.kind === 'qr' && state.backing !== 'simulator' ? (
              <SettingsRow
                title="Hardware wallet model"
                value={state.hardware.qrModel && state.hardware.qrModel !== 'other' ? state.hardware.model : 'Other'}
                subtitle="What Trikey asks of your QR device"
                onPress={() => router.push('/settings/device-model')}
              />
            ) : null}
          </ListGroup>
        </>
      ) : null}

      {wallet.dev?.forgetWallet && state.backing !== 'demo' ? (
        <>
          <SectionLabel>This phone</SectionLabel>
          <ListGroup>
            <SettingsRow title="Remove this wallet" subtitle="Deletes this phone's key and data, not your money" onPress={() => router.push('/settings/remove-wallet')} />
          </ListGroup>
        </>
      ) : null}

      {/* The wallet modes and the developer tools are a test build's (src/lib/build-channel.ts); the demo shows them too. */}
      {IS_TEST_BUILD || state.backing === 'demo' ? <DeveloperSection /> : <ReleaseDiagnostics />}

      <SectionLabel>About</SectionLabel>
      <ListGroup>
        {/* Holding the version opens Preview, for the publisher only (it needs the publisher key's signature). A test build has every feature already. */}
        <Pressable accessible={false} delayLongPress={1500} onLongPress={IS_TEST_BUILD ? undefined : () => router.push('/settings/preview')}>
          <SettingsRow
            title={appDisplayName(Platform.OS, ANDROID_VARIANT, IS_TEST_BUILD ? 'test' : 'release')}
            value={`${Constants.expoConfig?.version ?? ''} · not audited${IS_TEST_BUILD ? ' · test build' : ''}${previewOnUntil() ? ' · preview' : ''}`}
          />
        </Pressable>
        {CAN_CHECK_FOR_UPDATES ? <UpdateCheck /> : null}
        <SettingsRow title="Report a problem" subtitle="Opens a public GitHub issue" onPress={() => router.push('/settings/report')} />
        {donationAddress() ? (
          <SettingsRow title="Support the project" subtitle="Donations, and what they pay for" onPress={() => router.push('/settings/support')} />
        ) : null}
      </ListGroup>
    </Screen>
  );
}

/**
 * "Several wallets" (docs/design/multi-wallet.md, section 5): off by default, and then Home has no wallet switcher and
 * Settings no Wallets row. On and locked while the phone holds more than one wallet, so none with money in it is hidden.
 */
function SeveralWalletsRow() {
  const wallet = useWalletService();
  const state = useWallet();
  const { on, locked, lockedText } = severalWalletsSetting(state);
  return (
    <View className="min-h-16 flex-row items-center justify-between gap-4 px-4 py-3">
      <View className="flex-1">
        <Text nativeID="several-wallets-label" className="text-base leading-6">
          {SEVERAL_WALLETS.title}
        </Text>
        <Text className="text-muted-foreground text-sm leading-5">{SEVERAL_WALLETS.short}</Text>
        {lockedText ? <Text className="text-muted-foreground text-sm leading-5">{lockedText}</Text> : null}
      </View>
      <Switch
        checked={on}
        disabled={locked}
        onCheckedChange={(next) => {
          if (!locked) wallet.setSeveralWallets(next);
        }}
        aria-labelledby="several-wallets-label"
        accessibilityLabel={SEVERAL_WALLETS.title}
        accessibilityHint={lockedText ?? SEVERAL_WALLETS.short}
      />
    </View>
  );
}

/**
 * The wallet mode (Demo, Simulator, Real) and the developer tools. The mode switch is here in every mode, because it is
 * how a phone gets out of one; the sample-data switches are the demo's.
 */
function DeveloperSection() {
  const router = useRouter();
  const wallet = useWalletService();
  const state = useWallet();
  const dev = wallet.dev;
  const rk = state.mode === 'recoveryKey';
  const info = dev?.info?.() ?? [];

  return (
    <>
      <SectionLabel>Developer</SectionLabel>
      <ListGroup>
        <ModeSwitcher />
        {state.network ? (
          <View className="gap-0.5 px-4 py-3">
            <Text className="text-sm font-medium leading-5">Network</Text>
            <Text className="text-muted-foreground text-sm leading-5">
              {state.network === 'bitcoin' ? 'Mainnet' : state.network[0]!.toUpperCase() + state.network.slice(1)}
              {state.backing === 'real' ? ' · chosen when the wallet was created' : ''}
            </Text>
          </View>
        ) : null}
        {info.length > 0 ? (
          <View className="gap-0.5 px-4 py-3">
            {info.map((line) => (
              <Text key={line} className="text-muted-foreground font-mono text-xs leading-[18px]" selectable>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
        {state.capabilities.recoveryKey && state.backing === 'demo' ? (
          <View className="min-h-16 flex-row items-center justify-between gap-4 px-4">
            <View className="flex-1">
              <Text nativeID="rk-mode-label" className="text-base leading-6">
                Recovery Key mode
              </Text>
              <Text className="text-muted-foreground text-sm leading-5">Show the home for a wallet with no home server.</Text>
            </View>
            <Switch
              checked={rk}
              onCheckedChange={(on) => wallet.setMode(on ? 'recoveryKey' : 'guardian')}
              aria-labelledby="rk-mode-label"
              accessibilityLabel="Recovery Key mode"
            />
          </View>
        ) : null}
        {dev?.setNodeRpc && !rk ? (
          <>
            <View className="min-h-16 flex-row items-center justify-between gap-4 px-4">
              <View className="flex-1">
                <Text nativeID="node-rpc-label" className="text-base leading-6">
                  Guardian has its node's RPC
                </Text>
                <Text className="text-muted-foreground text-sm leading-5">Off: receiving silent payments pauses, as when a guardian answers 1700.</Text>
              </View>
              <Switch
                checked={state.silentPayments.scan.state !== 'needs_node_rpc'}
                onCheckedChange={(on) => dev.setNodeRpc!(on)}
                aria-labelledby="node-rpc-label"
                accessibilityLabel="Guardian has its node's RPC"
              />
            </View>
            {dev.setHelperFunded ? (
              <View className="min-h-16 flex-row items-center justify-between gap-4 px-4">
                <View className="flex-1">
                  <Text nativeID="helper-funded-label" className="text-base leading-6">
                    Helper coin funded
                  </Text>
                  <Text className="text-muted-foreground text-sm leading-5">Off: a silent payment asks to fund the helper first.</Text>
                </View>
                <Switch
                  checked={state.silentPayments.helper.funded}
                  onCheckedChange={(on) => dev.setHelperFunded!(on)}
                  aria-labelledby="helper-funded-label"
                  accessibilityLabel="Helper coin funded"
                />
              </View>
            ) : null}
          </>
        ) : null}
        {dev?.setDemoSavings && !rk ? (
          <View className="min-h-16 flex-row items-center justify-between gap-4 px-4">
            <View className="flex-1">
              <Text nativeID="demo-savings-label" className="text-base leading-6">
                Savings with money in it
              </Text>
              <Text className="text-muted-foreground text-sm leading-5">Off: no Savings, as for everyone who never sets it up.</Text>
            </View>
            <Switch
              checked={state.savings.status === 'active'}
              onCheckedChange={(on) => dev.setDemoSavings!(on)}
              aria-labelledby="demo-savings-label"
              accessibilityLabel="Savings with money in it"
            />
          </View>
        ) : null}
        {dev?.setGuardianStatus && !rk ? (
          <View className="gap-2 px-4 py-3">
            <Text className="text-sm font-medium leading-5">Guardian status</Text>
            <Segmented<GuardianStatus>
              accessibilityLabel="Guardian status"
              value={state.guardian.status}
              onChange={(status) => dev.setGuardianStatus!(status)}
              options={[
                { value: 'online', label: 'Online' },
                { value: 'locked', label: 'Locked' },
                { value: 'offline', label: 'Offline' },
              ]}
            />
          </View>
        ) : null}
      </ListGroup>
      {dev?.simChain ? <SimulatorChainTools /> : null}
      <SelfTestRow />
      <View className={IS_IOS ? 'gap-3' : 'gap-3 pb-2'}>
        {dev?.simulateRecoveryFromElsewhere && !rk ? (
          <AppButton
            title="Simulate a recovery from another device"
            variant="outline"
            onPress={() => {
              dev.simulateRecoveryFromElsewhere!();
              router.push('/recover/alert');
            }}
          />
        ) : null}
        {dev?.simulateContactLock && state.contactLock?.on && state.guardian.status !== 'locked' && !rk ? (
          <AppButton title="Simulate a contact locking the guardian" variant="outline" onPress={() => dev.simulateContactLock!()} />
        ) : null}
        {dev?.simulateRecoveryCoin && state.recovery?.origin === 'this-phone' && !rk ? (
          <AppButton
            title="Simulate a coin arriving during the recovery"
            variant="outline"
            onPress={() => {
              dev.simulateRecoveryCoin!();
              router.push('/recover/waiting');
            }}
          />
        ) : null}
        {dev?.simulateRecoveryAccessExpiry && state.recovery?.origin === 'this-phone' && !rk ? (
          <AppButton
            title={state.recovery.accessExpired ? 'Renew the recovery access' : 'Simulate the recovery access running out'}
            variant="outline"
            onPress={() => {
              dev.simulateRecoveryAccessExpiry!();
              router.push('/recover/waiting');
            }}
          />
        ) : null}
        {dev?.finishRecovery && state.recovery && !rk ? (
          <AppButton
            title="Finish the recovery now"
            variant="outline"
            onPress={() => {
              dev.finishRecovery!();
              router.push('/recover/done');
            }}
          />
        ) : null}
        {dev?.simulateRecoveryKeyAlerts && rk ? <AppButton title="Simulate a refill sent by someone else" variant="outline" onPress={() => dev.simulateRecoveryKeyAlerts!()} /> : null}
        {dev?.useNewSimulatedDevice ? <NewDeviceButton onSwap={dev.useNewSimulatedDevice} /> : null}
        {dev?.restartOnboarding ? (
          <AppButton
            title="Replay onboarding"
            variant="outline"
            onPress={() => {
              dev.restartOnboarding!();
              router.dismissAll();
              router.replace('/welcome');
            }}
          />
        ) : null}
      </View>
    </>
  );
}

/** Simulator: a new simulated hardware wallet, so "Lost my hardware wallet" has a replacement to connect. */
function NewDeviceButton({ onSwap }: { onSwap: () => string }) {
  const [fingerprint, setFingerprint] = useState<string | null>(null);
  return (
    <View className="gap-2">
      <AppButton title="Use a new simulated hardware wallet" variant="outline" onPress={() => setFingerprint(onSwap())} />
      {fingerprint ? (
        <Text className="text-muted-foreground text-[13px] leading-[18px]">
          The next hardware wallet the app connects is a new one ({fingerprint}). The old one is "lost".
        </Text>
      ) : null}
    </View>
  );
}

/** A release build's stand-in for Developer: the network the wallet is on, and the phone's own checks. */
function ReleaseDiagnostics() {
  const state = useWallet();
  return (
    <>
      <SectionLabel>Diagnostics</SectionLabel>
      <ListGroup>
        {state.network ? <SettingsRow title="Network" value={state.network === 'bitcoin' ? 'Mainnet' : state.network[0]!.toUpperCase() + state.network.slice(1)} /> : null}
      </ListGroup>
      <SelfTestRow />
    </>
  );
}

/** Simulator, Recovery Key mode: the simulated chain on the developer's computer (`npm run rk-sim -w @trikey/mobile`). */
function SimulatorChainTools() {
  const wallet = useWalletService();
  const { busy, run, message, error } = useAction();
  const [last, setLast] = useState<string | null>(null);
  const sim = wallet.dev!.simChain!;
  const mine = async (blocks: number) => {
    const r = await run(sim.mine(blocks));
    if (r.ok) setLast(`Mined ${blocks.toLocaleString('en-US')} ${blocks === 1 ? 'block' : 'blocks'}. The chain is at block ${r.value.height.toLocaleString('en-US')}.`);
  };
  const fund = async (target: 'vault' | 'spending', sats: number) => {
    const r = await run(sim.fund(target, sats));
    if (r.ok) setLast(`Paid ${formatSats(sats)} sats to ${r.value.address.slice(0, 14)}… and mined a block (now ${r.value.height.toLocaleString('en-US')}).`);
  };
  return (
    <View className="gap-3">
      <Text role="heading" className="text-sm font-medium leading-5">
        Simulated chain
      </Text>
      <View className="flex-row gap-3">
        <AppButton title="Mine 1" variant="outline" size="compact" className="flex-1 self-auto" disabled={busy} onPress={() => void mine(1)} />
        <AppButton title="Mine 144" variant="outline" size="compact" className="flex-1 self-auto" disabled={busy} onPress={() => void mine(144)} />
        <AppButton title="Mine 1,008" variant="outline" size="compact" className="flex-1 self-auto" disabled={busy} onPress={() => void mine(1008)} />
      </View>
      <AppButton title="Fund the vault with 1,000,000 sats" variant="outline" disabled={busy} onPress={() => void fund('vault', 1_000_000)} />
      <AppButton title="Fund the spending balance with 100,000 sats" variant="outline" disabled={busy} onPress={() => void fund('spending', 100_000)} />
      {last ? <Text className="text-muted-foreground text-[13px] leading-[18px]">{last}</Text> : null}
      <ActionNotice message={message} error={error} />
    </View>
  );
}

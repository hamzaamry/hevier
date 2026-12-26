import { useEffect, useRef, useState } from 'react';
import { AppState, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraRotate } from 'phosphor-react-native/src/icons/CameraRotate';
import { Timer } from 'phosphor-react-native/src/icons/Timer';
import { X } from 'phosphor-react-native/src/icons/X';

import { Button } from '@/components/ui/Button';
import { POSES, PROGRESS_CAMERA } from '@/constants/body';
import { POSE_LABELS } from '@/constants/labels';
import { BORDER_WIDTHS, HIT_SLOPS, LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { BODY_SIZES, ICON_SIZES } from '@/constants/sizes';
import { COLORS, LINE_HEIGHTS, TYPE, withAlpha } from '@/constants/theme';
import { MS_PER_SECOND } from '@/constants/time';
import { shortDate } from '@/lib/format/date';
import { dropCached } from '@/lib/progressPhotos';
import { mediaUri } from '@/lib/workoutMedia';
import { Photo } from './Photo';
import type { CameraActionProps, CameraReviewProps, ProgressCameraProps } from './types';

// The progress photo camera: the last photo of the pose faded over the preview, a timer,
// then Retake or Use photo, which moves on to the next pose without one.
export function ProgressCamera({ start, drafts, previous, onUse, onGallery, onClose }: ProgressCameraProps) {
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission, readPermission] = useCameraPermissions();
  const [pose, setPose] = useState(start);
  const [facing, setFacing] = useState<CameraType>('back');
  const [overlay, setOverlay] = useState(true);
  const [timer, setTimer] = useState<number>(PROGRESS_CAMERA.timers[0]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [shot, setShot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [taking, setTaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const last = previous[pose];

  async function take() {
    if (taking) return;
    setTaking(true);
    setError(null);
    try {
      const photo = await camera.current?.takePictureAsync({ quality: 1 });
      if (photo) setShot(photo.uri);
    } catch (e) {
      console.warn('[progress camera] failed', e);
      setError("Couldn't take the photo. Try again.");
    } finally {
      setTaking(false);
    }
  }

  const takeNow = useRef(take);
  useEffect(() => {
    takeNow.current = take;
  });
  useEffect(() => {
    if (countdown === null) return;
    const wait = setTimeout(() => {
      if (countdown > 1) return setCountdown(countdown - 1);
      setCountdown(null);
      void takeNow.current();
    }, MS_PER_SECOND);
    return () => clearTimeout(wait);
  }, [countdown]);

  // No photo is taken behind another app; back from Android's settings, the permission may have changed.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setCountdown(null);
      else readPermission().catch((e) => console.warn('[progress camera] permission check failed', e));
    });
    return () => sub.remove();
  }, [readPermission]);

  function shutter() {
    if (countdown !== null) setCountdown(null);
    else if (timer > 0) setCountdown(timer);
    else void take();
  }

  function pickPose(next: (typeof POSES)[number]) {
    setCountdown(null);
    setPose(next);
  }

  function retake() {
    if (busy) return;
    if (shot) dropCached(shot);
    setShot(null);
    setReady(false);
    setError(null);
  }

  async function use() {
    if (!shot || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onUse(pose, shot);
      const empty = POSES.find((p) => p !== pose && !drafts[p]);
      if (!empty) return onClose();
      setShot(null);
      setReady(false);
      setPose(empty);
    } catch (e) {
      console.warn('[progress camera] could not keep the photo', e);
      setError("Couldn't keep the photo. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function close() {
    if (busy || taking) return;
    if (shot) dropCached(shot);
    onClose();
  }

  const nextTimer = PROGRESS_CAMERA.timers[(PROGRESS_CAMERA.timers.findIndex((t) => t === timer) + 1) % PROGRESS_CAMERA.timers.length];

  return (
    <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={shot ? retake : close}>
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        {shot ? (
          <CameraReview uri={shot} pose={pose} previous={last} busy={busy} error={error} onRetake={retake} onUse={use} />
        ) : (
          <>
            <View style={styles.header}>
              <Pressable onPress={close} hitSlop={HIT_SLOPS.xl} accessibilityRole="button" accessibilityLabel="Close camera">
                <X size={ICON_SIZES.xl} color={COLORS.text} />
              </Pressable>
              <Text style={styles.title} numberOfLines={1}>
                {last && overlay ? `Match your ${shortDate(new Date(last.takenAt))} photo` : `${POSE_LABELS[pose]} photo`}
              </Text>
              <Pressable
                onPress={() => {
                  setCountdown(null);
                  setReady(false);
                  setFacing(facing === 'back' ? 'front' : 'back');
                }}
                disabled={taking}
                hitSlop={HIT_SLOPS.xl}
                accessibilityRole="button"
                accessibilityLabel="Switch camera">
                <CameraRotate size={ICON_SIZES.xl} color={COLORS.text} />
              </Pressable>
            </View>
            {permission?.granted ? (
              <>
                <View style={styles.preview}>
                  <CameraView
                    ref={camera}
                    style={StyleSheet.absoluteFill}
                    facing={facing}
                    ratio={PROGRESS_CAMERA.ratio}
                    onCameraReady={() => setReady(true)}
                    onMountError={() => setError("Couldn't open the camera.")}
                  />
                  {last && overlay && (
                    <Image
                      source={{ uri: mediaUri(last.file) }}
                      // The front camera's preview is a mirror; the saved photos are not.
                      style={[StyleSheet.absoluteFill, styles.overlay, facing === 'front' && styles.mirrored]}
                      resizeMode="cover"
                    />
                  )}
                  {countdown !== null && <Text style={styles.countdown}>{countdown}</Text>}
                </View>
                <View style={styles.controls}>
                  {error && <Text style={styles.error}>{error}</Text>}
                  <View style={styles.poses}>
                    {POSES.map((p) => (
                      <Pressable key={p} onPress={() => pickPose(p)} disabled={taking} hitSlop={HIT_SLOPS.lg} accessibilityRole="tab" accessibilityState={{ selected: p === pose }}>
                        <Text style={p === pose ? styles.poseOn : styles.pose}>{POSE_LABELS[p]}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={styles.buttons}>
                    <CameraAction label={overlay ? 'Overlay on' : 'Overlay off'} disabled={!last} onPress={() => setOverlay(!overlay)} />
                    <Pressable
                      style={[styles.shutter, (!ready || taking) && styles.disabled]}
                      onPress={shutter}
                      disabled={!ready || taking}
                      accessibilityRole="button"
                      accessibilityLabel={countdown === null ? 'Take photo' : 'Cancel timer'}>
                      <View style={[styles.shutterInner, countdown !== null && styles.shutterStop]} />
                    </Pressable>
                    <CameraAction
                      icon={<Timer size={ICON_SIZES.xl} color={COLORS.primary} />}
                      label={timer > 0 ? `${timer} s` : 'Off'}
                      onPress={() => {
                        setCountdown(null);
                        setTimer(nextTimer);
                      }}
                    />
                  </View>
                </View>
              </>
            ) : (
              permission && (
                <View style={styles.ask}>
                  <Text style={styles.askText}>
                    {permission.canAskAgain
                      ? 'Hevier needs the camera to take progress photos. They are kept only on this phone and in your own backups.'
                      : "The camera is turned off for Hevier in Android's settings. You can still pick a photo from the gallery."}
                  </Text>
                  {permission.canAskAgain && <Button label="Allow Camera" onPress={requestPermission} />}
                  <Button label="Choose from Gallery" variant={permission.canAskAgain ? 'secondary' : 'primary'} onPress={() => onGallery(pose)} />
                </View>
              )
            )}
          </>
        )}
      </View>
    </Modal>
  );
}

function CameraReview({ uri, pose, previous, busy, error, onRetake, onUse }: CameraReviewProps) {
  const [showLast, setShowLast] = useState(false);
  const date = previous && shortDate(new Date(previous.takenAt));
  return (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>{showLast && date ? `${POSE_LABELS[pose]}, ${date}` : `${POSE_LABELS[pose]}, new`}</Text>
      </View>
      <Photo uri={showLast && previous ? mediaUri(previous.file) : uri} style={styles.preview} />
      <View style={styles.controls}>
        {error && <Text style={styles.error}>{error}</Text>}
        <View style={styles.reviewButtons}>
          <Pressable onPress={onRetake} disabled={busy} hitSlop={HIT_SLOPS.xl}>
            <Text style={TYPE.row}>Retake</Text>
          </Pressable>
          {date && (
            <Pressable onPress={() => setShowLast(!showLast)} hitSlop={HIT_SLOPS.xl}>
              <Text style={styles.showLast}>{showLast ? 'Show new' : `Show ${date}`}</Text>
            </Pressable>
          )}
          <Pressable onPress={onUse} disabled={busy} hitSlop={HIT_SLOPS.xl}>
            <Text style={[styles.use, busy && styles.disabled]}>{busy ? 'Saving…' : 'Use photo'}</Text>
          </Pressable>
        </View>
      </View>
    </>
  );
}

function CameraAction({ label, icon, onPress, disabled }: CameraActionProps) {
  return (
    <Pressable style={[styles.action, disabled && styles.disabled]} onPress={onPress} disabled={disabled} hitSlop={HIT_SLOPS.md} accessibilityRole="button">
      {icon}
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    height: BODY_SIZES.tableRow,
    paddingHorizontal: LAYOUT.screenMargin,
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    ...TYPE.callout,
  },
  // Gives way on short screens, so the buttons always fit.
  preview: {
    flexShrink: 1,
    maxWidth: '100%',
    alignSelf: 'center',
    height: 'auto',
    width: '100%',
    aspectRatio: PROGRESS_CAMERA.aspect,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    opacity: PROGRESS_CAMERA.overlayOpacity,
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
  countdown: {
    ...TYPE.hugeBold,
    textShadowColor: withAlpha(COLORS.black, 0.8),
    textShadowRadius: 8,
  },
  controls: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: SPACE.lg,
    paddingVertical: SPACE.md,
  },
  error: {
    textAlign: 'center',
    ...TYPE.callout,
    color: COLORS.danger,
  },
  poses: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACE.xxl,
  },
  pose: {
    ...TYPE.callout,
    color: COLORS.textSecondary,
  },
  poseOn: {
    ...TYPE.calloutSemibold,
  },
  buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  action: {
    width: BODY_SIZES.controlWidth,
    alignItems: 'center',
    gap: SPACE.xs,
  },
  actionLabel: {
    textAlign: 'center',
    ...TYPE.small,
    color: COLORS.primary,
  },
  disabled: {
    opacity: 0.4,
  },
  shutter: {
    width: BODY_SIZES.shutter,
    height: BODY_SIZES.shutter,
    borderRadius: RADIUS.round,
    borderWidth: BORDER_WIDTHS.thick,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: BODY_SIZES.shutterInner - BORDER_WIDTHS.thick,
    height: BODY_SIZES.shutterInner - BORDER_WIDTHS.thick,
    borderRadius: RADIUS.round,
    backgroundColor: COLORS.white,
  },
  shutterStop: {
    width: BODY_SIZES.shutterInner / 2,
    height: BODY_SIZES.shutterInner / 2,
    borderRadius: RADIUS.sm,
  },
  reviewButtons: {
    paddingHorizontal: LAYOUT.screenMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  showLast: {
    ...TYPE.callout,
    color: COLORS.iconMuted,
  },
  use: {
    ...TYPE.rowSemibold,
    color: COLORS.primary,
  },
  ask: {
    padding: LAYOUT.screenMargin,
    gap: SPACE.lg,
  },
  askText: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
    color: COLORS.textSecondary,
  },
});

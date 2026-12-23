// Elbow Room: native iOS shell. Shows the bundled games full screen, offline.
#if __has_include(<UIKit/UIKit.h>)
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#else
typedef unsigned long UIRectEdge, UIInterfaceOrientationMask;
#import "apple.h"   // lets the shell compile without Xcode; that build has no AdMob
#endif

#if __has_include(<GoogleMobileAds/GoogleMobileAds.h>)
#define HAS_ADMOB 1
#import <GoogleMobileAds/GoogleMobileAds.h>
#import <UserMessagingPlatform/UserMessagingPlatform.h>

// The app's own AdMob units, and Google's public demo units for safe testing.
static NSString *const kLiveBanner = @"ca-app-pub-1027773368286782/7295850596";
static NSString *const kLiveReward = @"ca-app-pub-1027773368286782/7643334954";
static NSString *const kTestBanner = @"ca-app-pub-3940256099942544/2435281174";
static NSString *const kTestReward = @"ca-app-pub-3940256099942544/1712485313";
#endif

static NSString *const kSave = @"elbowroom.save";

@interface GameController : UIViewController <WKScriptMessageHandler, WKNavigationDelegate>
@property (nonatomic, strong) WKWebView *web;
@property (nonatomic, strong) UIImpactFeedbackGenerator *soft, *mid, *hard;
@property (nonatomic, strong) UINotificationFeedbackGenerator *note;
@end

#if HAS_ADMOB
// Banner on the home screen and optional rewarded ads. The page asks with short messages and hears back through ElbowNative().
@interface Ads : NSObject <GADBannerViewDelegate, GADFullScreenContentDelegate>
@property (nonatomic, weak) UIViewController *host;
@property (nonatomic, weak) WKWebView *web;
@property (nonatomic, strong) GADBannerView *banner;
@property (nonatomic, strong) GADRewardedAd *reward;
@property (nonatomic, strong) NSDate *bannerTried, *rewardAt, *rewardTried;
@property (nonatomic) BOOL asked, started, live, off, wantBanner, bannerOK, loadingReward, wantReward, earned;
@property (nonatomic) NSInteger bState, bCode, rState, rCode, tries, asks, turn;  // states: 0 not asked, 1 loading, 2 ready, 3 failed, 4 needs a privacy choice
@end
@implementation Ads
- (void)tell:(NSString *)json { [self.web evaluateJavaScript:[NSString stringWithFormat:@"window.ElbowNative&&ElbowNative(%@)", json] completionHandler:nil]; }

// For the status line in Settings: banner state and Google's error code, then the same for the video
- (void)report { [self tell:[NSString stringWithFormat:@"{st:[%ld,%ld,%ld,%ld]}", (long)self.bState, (long)self.bCode, (long)self.rState, (long)self.rCode]]; }
// No video to show. The page then plays a promo of its own, so the player still gets the reward.
- (void)noReward { self.wantReward = NO; [self tell:[NSString stringWithFormat:@"{reward:'none',code:%ld}", (long)self.rCode]]; }

// Consent first (needed in Europe and the UK), then start the SDK once.
- (void)begin {
  if (self.asked) return;
  self.asked = YES;
  __weak Ads *me = self;
  UMPConsentInformation *info = UMPConsentInformation.sharedInstance;
  [info requestConsentInfoUpdateWithParameters:[[UMPRequestParameters alloc] init] completionHandler:^(NSError *error) {
    if (error) { [me startIfAllowed:YES]; return; }
    [UMPConsentForm loadAndPresentIfRequiredFromViewController:me.host completionHandler:^(NSError *e) { [me startIfAllowed:NO]; }];
  }];
  if (info.canRequestAds) [self startIfAllowed:NO];
}
- (BOOL)regionNeedsConsent {
  NSString *r = [NSLocale.currentLocale objectForKey:NSLocaleCountryCode] ?: @"";
  return [@"AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH" containsString:r] && r.length > 0;
}
- (void)startIfAllowed:(BOOL)consentFailed {
  dispatch_async(dispatch_get_main_queue(), ^{
    BOOL ok = UMPConsentInformation.sharedInstance.canRequestAds || (consentFailed && ![self regionNeedsConsent]);
    if (!ok) { self.asked = NO; self.bState = self.rState = 4; [self report]; if (self.wantReward) [self noReward]; return; }
    if (self.started) return;
    self.started = YES;
    [GADMobileAds.sharedInstance startWithCompletionHandler:nil];
    if (self.wantBanner) [self showBanner];
    [self loadReward];
  });
}
- (void)showBanner {
  self.wantBanner = YES; self.off = NO;
  if (!self.started) { [self begin]; return; }
  if (!self.banner) {
    GADBannerView *b = [[GADBannerView alloc] initWithAdSize:GADAdSizeBanner];
    b.adUnitID = self.live ? kLiveBanner : kTestBanner;
    b.rootViewController = self.host;
    b.delegate = self;
    b.hidden = YES;
    b.translatesAutoresizingMaskIntoConstraints = NO;
    [self.host.view addSubview:b];
    [NSLayoutConstraint activateConstraints:@[
      [b.bottomAnchor constraintEqualToAnchor:self.host.view.safeAreaLayoutGuide.bottomAnchor],
      [b.centerXAnchor constraintEqualToAnchor:self.host.view.centerXAnchor] ]];
    self.banner = b; self.bState = 1;
    self.bannerTried = [NSDate date];
    [b loadRequest:[GADRequest request]];
  } else if (self.bannerOK) { self.banner.hidden = NO; [self tell:@"{banner:50}"]; }
  else if (-[self.bannerTried timeIntervalSinceNow] > 30) { self.bannerTried = [NSDate date]; [self.banner loadRequest:[GADRequest request]]; }  // offline last time: try again
}
- (void)hideBanner { self.wantBanner = NO; self.banner.hidden = YES; }
- (void)dropAds { self.off = YES; self.bState = self.rState = 0; self.wantBanner = NO; self.bannerOK = NO; [self.banner removeFromSuperview]; self.banner = nil; self.reward = nil; }
- (void)bannerViewDidReceiveAd:(GADBannerView *)b { self.bannerOK = YES; self.bState = 2; self.bCode = 0; b.hidden = !self.wantBanner; if (self.wantBanner) [self tell:@"{banner:50}"]; [self report]; NSLog(@"ELBOW banner loaded"); }
- (void)bannerView:(GADBannerView *)b didFailToReceiveAdWithError:(NSError *)e { self.bannerOK = NO; self.bState = 3; self.bCode = e.code; b.hidden = YES; [self tell:@"{banner:0}"]; [self report]; NSLog(@"ELBOW banner failed %ld %@", (long)e.code, e.localizedDescription); }

- (void)loadReward {
  if (!self.started || self.reward || self.loadingReward) return;
  self.loadingReward = YES; self.rState = 1; self.rewardTried = [NSDate date];
  BOOL live = self.live;
  __weak Ads *me = self;
  [GADRewardedAd loadWithAdUnitID:live ? kLiveReward : kTestReward request:[GADRequest request] completionHandler:^(GADRewardedAd *ad, NSError *error) {
    dispatch_async(dispatch_get_main_queue(), ^{
      me.loadingReward = NO;
      if (live != me.live) { [me loadReward]; return; }
      if (error) {
        NSLog(@"ELBOW reward failed %ld %@", (long)error.code, error.localizedDescription);
        me.rState = 3; me.rCode = error.code; [me report];
        if (me.wantReward) [me noReward];
        [me retryReward];
        return;
      }
      NSLog(@"ELBOW reward loaded");
      me.rState = 2; me.rCode = 0; me.tries = 0; me.rewardAt = [NSDate date];
      me.reward = ad; ad.fullScreenContentDelegate = me;
      [me report];
      if (me.wantReward) [me showReward];
    });
  }];
}
// Keep trying quietly, so a video is ready next time: after 20 s, 40 s, 80 s and so on, up to every 10 minutes
- (void)retryReward {
  NSInteger wait = self.tries > 4 ? 600 : 20 << self.tries, turn = ++self.turn;  // only the newest timer counts
  self.tries++;
  __weak Ads *me = self;
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, wait * NSEC_PER_SEC), dispatch_get_main_queue(), ^{ if (!me.off && me.turn == turn) [me loadReward]; });
}
- (void)showReward {
  self.wantReward = YES; self.off = NO;
  if (self.reward && -[self.rewardAt timeIntervalSinceNow] > 3300) self.reward = nil;  // Google's videos go stale after an hour
  if (!self.started) { self.asked = NO; [self begin]; }
  if (!self.reward) {
    [self loadReward];
    NSInteger ask = ++self.asks;
    __weak Ads *me = self;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 8 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{
      if (!me.wantReward || me.asks != ask) return;
      if (me.rState != 3) me.rCode = 5;  // still no answer: count it as a timeout
      [me noReward];
    });
    return;
  }
  self.wantReward = NO; self.earned = NO;
  __weak Ads *me = self;
  [self.reward presentFromRootViewController:self.host userDidEarnRewardHandler:^{
    me.earned = YES;
    if ([NSProcessInfo.processInfo.environment objectForKey:@"ELBOW_SELFTEST"])  // nobody is there to tap Close in the automatic test
      dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 2 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{ [me.host dismissViewControllerAnimated:NO completion:nil]; });
  }];
}
- (void)adDidDismissFullScreenContent:(id<GADFullScreenPresentingAd>)ad { self.reward = nil; [self tell:self.earned ? @"{reward:'earned'}" : @"{reward:'closed'}"]; [self loadReward]; }
- (void)ad:(id<GADFullScreenPresentingAd>)ad didFailToPresentFullScreenContentWithError:(NSError *)e { self.reward = nil; self.rCode = e.code; [self noReward]; [self loadReward]; }

// "a1" show banner, "ah" hide it during a match, "a0" ads off, "ar" rewarded, "ac" how are the ads doing, "al1"/"al0" real or test units
- (void)message:(NSString *)b {
  unichar c = [b characterAtIndex:1];
  if (c == '1') [self showBanner];
  else if (c == 'h') [self hideBanner];
  else if (c == '0') [self dropAds];
  else if (c == 'r') [self showReward];
  else if (c == 'c') { if (!self.off && !(self.rewardTried && -[self.rewardTried timeIntervalSinceNow] < 20)) [self loadReward]; [self report]; }  // at most one new request every 20 s
  else if (c == 'l' && b.length > 2) { BOOL v = [b characterAtIndex:2] == '1'; if (v != self.live) { BOOL w = self.wantBanner; [self dropAds]; self.live = v; if (w) [self showBanner]; self.off = NO; [self loadReward]; } }
}
@end
#endif

@interface GameController ()
#if HAS_ADMOB
@property (nonatomic, strong) Ads *ads;
#endif
@end

@implementation GameController

// Hands the last saved settings, stats and favourites to the page before it runs.
- (void)injectSave {
  WKUserContentController *ucc = self.web.configuration.userContentController;
  [ucc removeAllUserScripts];
  NSString *save = [[NSUserDefaults standardUserDefaults] stringForKey:kSave];
  NSString *b64 = save ? [[save dataUsingEncoding:4] base64EncodedStringWithOptions:0] : @"";
  NSString *extra = @"";
#if HAS_ADMOB
  // Google sends no real ads to an iPhone app that is not in the App Store, so every other copy uses Google's test ads.
  // An App Store copy has a receipt and no provisioning profile.
  NSURL *receipt = [NSBundle mainBundle].appStoreReceiptURL;
  BOOL store = !TARGET_OS_SIMULATOR && [[NSBundle mainBundle] pathForResource:@"embedded" ofType:@"mobileprovision"] == nil && receipt && [[NSFileManager defaultManager] fileExistsAtPath:receipt.path];
  extra = store ? @"window.__ADMOB=2;" : @"window.__ADMOB=1;";
  if ([[NSProcessInfo processInfo].environment objectForKey:@"ELBOW_SELFTEST"]) extra = [extra stringByAppendingString:@"window.__SELFTEST=1;"];
#endif
  NSString *js = [NSString stringWithFormat:@"window.__IOS=1;window.__SAVE=\"%@\";%@", b64, extra];
  [ucc addUserScript:[[WKUserScript alloc] initWithSource:js injectionTime:0 forMainFrameOnly:YES]];
}

- (void)loadGames {
  [self injectSave];
  NSURL *page = [[NSBundle mainBundle] URLForResource:@"index" withExtension:@"html" subdirectory:@"www"];
  [self.web loadFileURL:page allowingReadAccessToURL:page.URLByDeletingLastPathComponent];
}

- (void)viewDidLoad {
  [super viewDidLoad];
  UIColor *ink = [UIColor colorWithRed:27/255.0 green:24/255.0 blue:53/255.0 alpha:1];
  self.view.backgroundColor = ink;
  self.view.multipleTouchEnabled = YES;

  WKWebViewConfiguration *cfg = [[WKWebViewConfiguration alloc] init];
  cfg.allowsInlineMediaPlayback = YES;
  cfg.mediaTypesRequiringUserActionForPlayback = 0;
  [cfg.userContentController addScriptMessageHandler:self name:@"native"];

  WKWebView *w = [[WKWebView alloc] initWithFrame:self.view.bounds configuration:cfg];
  w.autoresizingMask = 2 | 16;                      // flexible width and height
  w.opaque = NO;
  w.backgroundColor = ink;
  w.multipleTouchEnabled = YES;
  w.allowsLinkPreview = NO;
  w.navigationDelegate = self;
  UIScrollView *s = w.scrollView;
  s.bounces = NO; s.scrollEnabled = NO; s.delaysContentTouches = NO;
  s.contentInsetAdjustmentBehavior = 2;             // never
  s.backgroundColor = ink;
  [self.view addSubview:w];
  self.web = w;

  self.soft = [[UIImpactFeedbackGenerator alloc] initWithStyle:0];
  self.mid  = [[UIImpactFeedbackGenerator alloc] initWithStyle:1];
  self.hard = [[UIImpactFeedbackGenerator alloc] initWithStyle:2];
  self.note = [[UINotificationFeedbackGenerator alloc] init];
#if HAS_ADMOB
  self.ads = [[Ads alloc] init]; self.ads.host = self; self.ads.web = w;
  if (@available(iOS 16.4, *)) w.inspectable = YES;
#endif
  [self loadGames];
}

// Page -> app: "s{json}" saves, "h0".."h2" are taps, "hw" is a win, "k1"/"k0" keeps the screen awake.
- (void)userContentController:(WKUserContentController *)u didReceiveScriptMessage:(WKScriptMessage *)m {
  NSString *b = m.body;
  if (![b isKindOfClass:[NSString class]] || b.length < 2) return;
  unichar a = [b characterAtIndex:0], c = [b characterAtIndex:1];
  if (a == 's') [[NSUserDefaults standardUserDefaults] setObject:[b substringFromIndex:1] forKey:kSave];
  else if (a == 'h') {
    if (c == 'w') { [self.note notificationOccurred:0]; return; }
    UIImpactFeedbackGenerator *g = c == '0' ? self.soft : c == '1' ? self.mid : self.hard;
    [g impactOccurred]; [g prepare];
  }
#if HAS_ADMOB
  else if (a == 'a') [self.ads message:b];
  else if (a == 'z') NSLog(@"ELBOW %@", [b substringFromIndex:1]);   // self-test log lines
#endif
  else if (a == 'k') [UIApplication sharedApplication].idleTimerDisabled = (c == '1');
}

// If iOS reclaims the page's memory in the background, start it again instead of showing a blank screen.
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)w { [self loadGames]; }

- (BOOL)prefersStatusBarHidden { return YES; }
- (BOOL)prefersHomeIndicatorAutoHidden { return NO; }
- (UIRectEdge)preferredScreenEdgesDeferringSystemGestures { return 15; }  // all edges: four players share them
- (BOOL)shouldAutorotate { return YES; }
- (UIInterfaceOrientationMask)supportedInterfaceOrientations { return [UIDevice currentDevice].userInterfaceIdiom == 1 ? 6 : 2; }
@end

@interface SceneDelegate : UIResponder <UIWindowSceneDelegate>
@property (nonatomic, strong) UIWindow *window;
@end
@implementation SceneDelegate
- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)s options:(UISceneConnectionOptions *)o {
  if (![scene isKindOfClass:[UIWindowScene class]]) return;
  self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
  self.window.rootViewController = [[GameController alloc] init];
  [self.window makeKeyAndVisible];
}
@end

@interface AppDelegate : UIResponder <UIApplicationDelegate> @end
@implementation AppDelegate
- (BOOL)application:(UIApplication *)a didFinishLaunchingWithOptions:(NSDictionary *)o { return YES; }
@end

int main(int argc, char **argv) {
  @autoreleasepool { return UIApplicationMain(argc, argv, nil, NSStringFromClass([AppDelegate class])); }
}

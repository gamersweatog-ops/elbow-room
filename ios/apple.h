// Hand-written declarations of the few public iOS APIs this shell calls.
#include <stdbool.h>
typedef bool BOOL;
#define YES __objc_yes
#define NO __objc_no
#define nil ((id)0)
typedef long NSInteger; typedef unsigned long NSUInteger; typedef double CGFloat; typedef unsigned short unichar;
typedef struct CGPoint { CGFloat x, y; } CGPoint;
typedef struct CGSize { CGFloat width, height; } CGSize;
typedef struct CGRect { CGPoint origin; CGSize size; } CGRect;
@class NSString, NSData, NSURL, NSBundle, NSUserDefaults, NSDictionary, NSSet;
@class UIApplication, UIScreen, UIColor, UIView, UIWindow, UIScrollView, UIScene, UIWindowScene, UISceneSession, UISceneConnectionOptions, UIDevice;
@class WKWebView, WKUserContentController, WKScriptMessage, WKUserScript, WKNavigation;

@protocol NSObject
- (BOOL)isKindOfClass:(Class)c;
@end
__attribute__((objc_root_class)) @interface NSObject <NSObject> { Class isa; }
+ (instancetype)alloc; + (Class)class;
- (instancetype)init;
- (void)dealloc;
@end
@interface NSString : NSObject
+ (instancetype)stringWithFormat:(NSString *)f, ...;
@property (readonly) NSUInteger length;
- (unichar)characterAtIndex:(NSUInteger)i;
- (NSString *)substringFromIndex:(NSUInteger)i;
- (NSData *)dataUsingEncoding:(NSUInteger)e;
@end
@interface NSData : NSObject
- (NSString *)base64EncodedStringWithOptions:(NSUInteger)o;
@end
@interface NSURL : NSObject
@property (readonly) NSURL *URLByDeletingLastPathComponent;
@end
@interface NSBundle : NSObject
+ (NSBundle *)mainBundle;
- (NSURL *)URLForResource:(NSString *)n withExtension:(NSString *)e subdirectory:(NSString *)s;
@end
@interface NSUserDefaults : NSObject
+ (NSUserDefaults *)standardUserDefaults;
- (NSString *)stringForKey:(NSString *)k;
- (void)setObject:(id)o forKey:(NSString *)k;
@end
extern NSString *NSStringFromClass(Class c);

@interface UIResponder : NSObject @end
@interface UIColor : NSObject
+ (UIColor *)colorWithRed:(CGFloat)r green:(CGFloat)g blue:(CGFloat)b alpha:(CGFloat)a;
@end
@interface UIView : UIResponder
@property (nonatomic) CGRect frame; @property (nonatomic) CGRect bounds;
@property (nonatomic) NSUInteger autoresizingMask;
@property (nonatomic, copy) UIColor *backgroundColor;
@property (nonatomic, getter=isOpaque) BOOL opaque;
@property (nonatomic, getter=isMultipleTouchEnabled) BOOL multipleTouchEnabled;
- (void)addSubview:(UIView *)v;
@end
@interface UIScrollView : UIView
@property (nonatomic) BOOL bounces; @property (nonatomic, getter=isScrollEnabled) BOOL scrollEnabled;
@property (nonatomic) NSInteger contentInsetAdjustmentBehavior;
@property (nonatomic) BOOL delaysContentTouches;
@end
@interface UIViewController : UIResponder
@property (nonatomic, strong) UIView *view;
- (void)viewDidLoad;
@end
@interface UIDevice : NSObject
+ (UIDevice *)currentDevice; @property (readonly) NSInteger userInterfaceIdiom;
@end
@protocol UIApplicationDelegate <NSObject> @end
@interface UIApplication : UIResponder
+ (UIApplication *)sharedApplication;
@property (nonatomic, getter=isIdleTimerDisabled) BOOL idleTimerDisabled;
@end
@interface UIScene : UIResponder @end
@interface UIWindowScene : UIScene @end
@interface UIWindow : UIView
- (instancetype)initWithWindowScene:(UIWindowScene *)s;
@property (nonatomic, strong) UIViewController *rootViewController;
- (void)makeKeyAndVisible;
@end
@protocol UISceneDelegate <NSObject> @end
@protocol UIWindowSceneDelegate <UISceneDelegate>
@property (nonatomic, strong) UIWindow *window;
@end
@interface UIFeedbackGenerator : NSObject
- (void)prepare;
@end
@interface UIImpactFeedbackGenerator : UIFeedbackGenerator
- (instancetype)initWithStyle:(NSInteger)s;
- (void)impactOccurred;
@end
@interface UINotificationFeedbackGenerator : UIFeedbackGenerator
- (void)notificationOccurred:(NSInteger)t;
@end
extern int UIApplicationMain(int argc, char **argv, NSString *principal, NSString *delegate);

@interface WKUserScript : NSObject
- (instancetype)initWithSource:(NSString *)s injectionTime:(NSInteger)t forMainFrameOnly:(BOOL)m;
@end
@interface WKScriptMessage : NSObject
@property (nonatomic, readonly) id body;
@end
@protocol WKScriptMessageHandler <NSObject>
- (void)userContentController:(WKUserContentController *)u didReceiveScriptMessage:(WKScriptMessage *)m;
@end
@protocol WKNavigationDelegate <NSObject>
@optional
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)w;
@end
@interface WKUserContentController : NSObject
- (void)addScriptMessageHandler:(id<WKScriptMessageHandler>)h name:(NSString *)n;
- (void)addUserScript:(WKUserScript *)s;
- (void)removeAllUserScripts;
@end
@interface WKWebViewConfiguration : NSObject
@property (nonatomic, strong) WKUserContentController *userContentController;
@property (nonatomic) BOOL allowsInlineMediaPlayback;
@property (nonatomic) NSUInteger mediaTypesRequiringUserActionForPlayback;
@end
@interface WKWebView : UIView
- (instancetype)initWithFrame:(CGRect)f configuration:(WKWebViewConfiguration *)c;
@property (nonatomic, readonly, strong) UIScrollView *scrollView;
@property (nonatomic, readonly, copy) WKWebViewConfiguration *configuration;
@property (nonatomic, weak) id<WKNavigationDelegate> navigationDelegate;
@property (nonatomic) BOOL allowsLinkPreview;
- (WKNavigation *)loadFileURL:(NSURL *)u allowingReadAccessToURL:(NSURL *)d;
@end

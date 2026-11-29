import UIKit
import WebKit

final class SceneDelegate: UIResponder, UIWindowSceneDelegate, WKNavigationDelegate {
    var window: UIWindow?

    func scene(
        _ scene: UIScene,
        willConnectTo session: UISceneSession,
        options connectionOptions: UIScene.ConnectionOptions
    ) {
        guard let windowScene = scene as? UIWindowScene else { return }
        let webView = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
        webView.navigationDelegate = self
        webView.allowsBackForwardNavigationGestures = false
        if let webRoot = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web") {
            webView.loadFileURL(webRoot, allowingReadAccessTo: webRoot.deletingLastPathComponent())
        }

        let root = UIViewController()
        root.view.backgroundColor = UIColor(red: 0.03, green: 0.04, blue: 0.09, alpha: 1)
        root.view.addSubview(webView)
        webView.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: root.view.topAnchor),
            webView.bottomAnchor.constraint(equalTo: root.view.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: root.view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: root.view.trailingAnchor)
        ])

        let appWindow = UIWindow(windowScene: windowScene)
        appWindow.rootViewController = root
        appWindow.tintColor = .systemPurple
        window = appWindow
        appWindow.makeKeyAndVisible()
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
        if url.scheme == "https", url.host == "voice.google.com" {
            UIApplication.shared.open(url)
            decisionHandler(.cancel)
        } else {
            decisionHandler(.allow)
        }
    }
}

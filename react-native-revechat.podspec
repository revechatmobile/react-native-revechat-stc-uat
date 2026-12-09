require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

# 3.1.5-stc is the STC build of ReveChatSDK 3.1.5 (production by default, UAT via setEnvironment): an XCFramework
# (device + simulator) whose only dependency is WebRTC-lib. The host Podfile adds
#   pod 'ReveChatSDK', :podspec => 'https://static.revechat.com/sdk/ios/3.1.5-stc/ReveChatSDK.podspec.json'
# Override per app with REVECHAT_IOS_SDK_VERSION.
sdk_version = ENV["REVECHAT_IOS_SDK_VERSION"] || "3.1.5-stc"

Pod::Spec.new do |s|
  s.name         = "react-native-revechat"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.homepage     = package["homepage"]
  s.license      = package["license"]
  s.authors      = package["author"]

  s.platforms    = { :ios => "15.0" }
  s.source       = { :git => package["repository"]["url"], :tag => "v#{s.version}" }

  s.source_files = "ios/**/*.{h,m,mm}"

  s.dependency "ReveChatSDK", sdk_version

  if respond_to?(:install_modules_dependencies, true)
    install_modules_dependencies(s)
  else
    s.dependency "React-Core"
  end
end

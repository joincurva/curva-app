import ExpoModulesCore
import StoreKit

// Asks the fan for Apple Music access, then trades Curva's developer token for a Music User Token.
// Curva uses the token once to read artist names from the fan's library and does not store it.
public class CurvaMusicModule: Module {
  private var controller: SKCloudServiceController?

  public func definition() -> ModuleDefinition {
    Name("CurvaMusic")

    AsyncFunction("requestUserToken") { (developerToken: String, promise: Promise) in
      SKCloudServiceController.requestAuthorization { status in
        guard status == .authorized else {
          promise.reject("E_MUSIC_DENIED", "Apple Music access was not allowed.")
          return
        }
        DispatchQueue.main.async {
          let controller = SKCloudServiceController()
          self.controller = controller
          controller.requestUserToken(forDeveloperToken: developerToken) { token, error in
            self.controller = nil
            if let token = token, !token.isEmpty {
              promise.resolve(token)
            } else {
              promise.reject("E_MUSIC_TOKEN", error?.localizedDescription ?? "Apple Music did not return access.")
            }
          }
        }
      }
    }
  }
}

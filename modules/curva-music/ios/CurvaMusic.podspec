Pod::Spec.new do |s|
  s.name           = 'CurvaMusic'
  s.version        = '1.0.0'
  s.summary        = 'Asks the fan for Apple Music access and returns a Music User Token.'
  s.author         = 'Curva LLC'
  s.homepage       = 'https://joincurva.com'
  s.license        = { :type => 'Proprietary' }
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'StoreKit'
  s.source_files   = '**/*.swift'
end

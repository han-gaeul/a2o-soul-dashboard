# 문식당 홈 화면 위젯(WidgetKit 확장)을 Xcode 프로젝트에 붙임 — CI(macOS)에서 cap sync 다음에 실행, 이미 있으면 그냥 넘어감
require 'xcodeproj'
proj = Xcodeproj::Project.open(File.join(__dir__, '..', 'ios', 'App', 'App.xcodeproj'))
if proj.targets.any? { |t| t.name == 'MoonWidget' }
  puts 'MoonWidget already there'; exit 0
end
app = proj.targets.find { |t| t.name == 'App' }
w = proj.new_target(:app_extension, 'MoonWidget', :ios, '17.0', nil, :swift)
grp = proj.main_group.new_group('MoonWidget', '../../widget')
w.add_file_references([grp.new_file('MoonWidget.swift')])
grp.new_file('Info.plist')
w.build_configurations.each do |c|
  s = c.build_settings
  s['PRODUCT_BUNDLE_IDENTIFIER'] = 'com.a2osoultracker.moonsikdang.widget'
  s['PRODUCT_NAME'] = '$(TARGET_NAME)'
  s['INFOPLIST_FILE'] = '../../widget/Info.plist'
  s['GENERATE_INFOPLIST_FILE'] = 'NO'
  s['SWIFT_VERSION'] = '5.0'
  s['TARGETED_DEVICE_FAMILY'] = '1'
  s['IPHONEOS_DEPLOYMENT_TARGET'] = '17.0'
  s['MARKETING_VERSION'] = '1.0.1'  # 앱(project.pbxproj)과 같게
  s['CURRENT_PROJECT_VERSION'] = '1'
  s['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks', '@executable_path/../../Frameworks']
  s['SKIP_INSTALL'] = 'YES'
  s['CODE_SIGN_STYLE'] = 'Automatic'
  s['ASSETCATALOG_COMPILER_WIDGET_BACKGROUND_COLOR_NAME'] = ''
end
w.add_system_framework(['WidgetKit', 'SwiftUI'])
embed = app.new_copy_files_build_phase('Embed Foundation Extensions')
embed.symbol_dst_subfolder_spec = :plug_ins
bf = embed.add_file_reference(w.product_reference, true)
bf.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }
app.add_dependency(w)
proj.save
puts 'MoonWidget added'

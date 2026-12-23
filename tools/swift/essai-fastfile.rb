# ◈ (2.2.0) Le Fastfile essayé sans Mac : ses vraies fonctions, sur une COPIE du projet Xcode, avec un faux Apple (les profils disent ce qu'on veut).
#   gem install --install-dir /tmp/gems xcodeproj ; GEM_PATH=/tmp/gems ruby tools/swift/essai-fastfile.rb
# Rien n'est construit, rien ne part, le dépôt n'est pas touché. Chaque cas : les options, ce qu'Apple a accordé → ce que l'app contient à la fin.
Encoding.default_external = Encoding::UTF_8
Encoding.default_internal = Encoding::UTF_8
require "tmpdir"
require "fileutils"
require "json"
require "xcodeproj"
RACINE = File.expand_path("../..", __dir__)
module UI
  DITS = []
  %w[message success important error].each { |m| define_singleton_method(m) { |t| DITS << "#{m} #{t}" } }
  def self.user_error!(t) = raise("ARRÊT : #{t}")
end
if ARGV[0].nil?
  cas = {
    "complet, tout accordé" => { env: { "PLOXI0N_COMPLET" => "1" }, app: %w[carplay-audio group-session journal.allow], groupe: true },
    "la montre ne se construit pas" => { env: { "PLOXI0N_COMPLET" => "1" }, app: %w[carplay-audio group-session journal.allow], groupe: true, montre_ratee: true },
    "complet, rien de neuf accordé" => { env: { "PLOXI0N_COMPLET" => "1" }, app: [], groupe: false },
    "complet, SharePlay seul, sans vlc" => { env: { "PLOXI0N_COMPLET" => "1", "PLOXI0N_MESSAGE" => "x [build] [sans vlc tunnel]" }, app: %w[group-session], groupe: true },
    "magasin" => { env: { "PLOXI0N_MAGASIN" => "1", "PLOXI0N_WIDGETS" => "1", "PLOXI0N_MESSAGE" => "[build] [magasin] [widgets]" }, app: [], groupe: true },
  }
  bilan = cas.map { |nom, c| [nom, JSON.parse(IO.popen(c[:env].merge("ESSAI" => c.to_json), [RbConfig.ruby, __FILE__, "un"], &:read).lines.last)] }.to_h
  puts JSON.pretty_generate(bilan)
  attendu = lambda { |nom, cle, v| (r = bilan[nom][cle]) == v or (warn("✗ #{nom} : #{cle} = #{r.inspect}, attendu #{v.inspect}"); $rate = true) }
  toutes = %w[PLOXI0N_BLE PLOXI0N_CARPLAY PLOXI0N_ENSEMBLE PLOXI0N_JOURNAL PLOXI0N_PLUGIONS]
  attendu.("complet, tout accordé", "conditions", toutes)
  attendu.("complet, tout accordé", "extensions", %w[PloxionCoffre PloxionMontre PloxionNotifs PloxionPartage PloxionTunnel PloxionWidgets])
  attendu.("complet, tout accordé", "montre", ["watchos", "ch.j0bot.ploxi0n.watchkitapp", "$(CONTENTS_FOLDER_PATH)/Watch", "PloxionMontre.app", 1, 1])
  attendu.("la montre ne se construit pas", "extensions", %w[PloxionCoffre PloxionNotifs PloxionPartage PloxionTunnel PloxionWidgets])
  attendu.("la montre ne se construit pas", "montre", nil)
  attendu.("la montre ne se construit pas", "embarquees", %w[PloxionCoffre PloxionNotifs PloxionPartage PloxionTunnel PloxionWidgets])
  attendu.("complet, tout accordé", "resignes", 0)
  attendu.("complet, rien de neuf accordé", "conditions", %w[PLOXI0N_BLE PLOXI0N_PLUGIONS])
  attendu.("complet, rien de neuf accordé", "extensions", %w[PloxionCoffre PloxionMontre PloxionNotifs PloxionTunnel PloxionWidgets])
  attendu.("complet, rien de neuf accordé", "souples", [])
  attendu.("complet, rien de neuf accordé", "scene", false)
  attendu.("complet, rien de neuf accordé", "resignes", 1)
  attendu.("complet, SharePlay seul, sans vlc", "conditions", %w[PLOXI0N_BLE PLOXI0N_ENSEMBLE PLOXI0N_PLUGIONS])
  attendu.("complet, SharePlay seul, sans vlc", "vlc", false)
  attendu.("magasin", "conditions", [])
  attendu.("magasin", "extensions", %w[PloxionWidgets])
  attendu.("magasin", "souples", [])
  puts $rate ? "✗ raté" : "✓ le Fastfile fait ce qu'il dit"
  exit($rate ? 1 : 0)
end

cas = JSON.parse(ENV["ESSAI"])
DOSSIER = Dir.mktmpdir
at_exit { FileUtils.rm_rf(DOSSIER) }
FileUtils.mkdir_p("#{DOSSIER}/ios")
FileUtils.mkdir_p("#{DOSSIER}/fastlane")
system("tar", "-C", RACINE, "--exclude=target", "-cf", "#{DOSSIER}/x.tar", "ios/App") && system("tar", "-C", DOSSIER, "-xf", "#{DOSSIER}/x.tar")
lib = "#{DOSSIER}/ios/App/PloxionTunnel/wg/target/aarch64-apple-ios/release"   # la CI la compile avant (cargo) : ici, une boîte vide
FileUtils.mkdir_p(lib)
FileUtils.touch("#{lib}/libploxiwg.a")
FileUtils.cp("#{RACINE}/fastlane/Fastfile", "#{DOSSIER}/fastlane/Fastfile")
class Fast
  def default_platform(_) = nil
  def platform(_) = yield
  def lane(_) = nil
  def private_lane(_) = nil
  def desc(_) = nil
end
f = Fast.new
f.instance_eval(File.read("#{DOSSIER}/fastlane/Fastfile"), "#{DOSSIER}/fastlane/Fastfile")
C = f.singleton_class
k = ->(n) { C.const_get(n) }
f.define_singleton_method(:droits_du_profil) do |id|
  id.end_with?(".partage") ? { "com.apple.security.application-groups" => cas["groupe"] ? ["group.ch.j0bot.ploxi0n"] : [] } : cas["app"].to_h { |d| ["com.apple.developer.#{d}", true] }
end
resignes = 0
# le même ordre que la lane beta
f.ajouter_confidentialite; f.ajouter_langues; f.ajouter_phrases_siri
f.ajouter_vlc if k["VLC"]
f.modes_magasin if k["MAGASIN"] && !k["BLE"]
f.autorisations_magasin if k["MAGASIN"]
f.ajouter_ble if k["BLE"]
f.ajouter_carplay if k["CARPLAY"]
f.ajouter_plugions if k["PLUGIONS"]
f.ajouter_souples
f.ajouter_widgets if k["WIDGETS"]
f.ajouter_notifs if k["NOTIFS"]
f.ajouter_partage if k["PARTAGE"]
(f.ajouter_coffre; f.droit_coffre_app) if k["COFFRE"]
(f.ajouter_tunnel; f.droit_tunnel_app) if k["TUNNEL"]
if k["MONTRE"]
  f.ajouter_montre
  f.ajouter_montre   # deux fois : idempotent
  f.retirer_extension("PloxionMontre") if cas["montre_ratee"]   # le deuxième essai de la lane, sans elle
end
dehors = k["COMPLET"] ? f.assouplir(false, -> { resignes += 1 }) : []
p = Xcodeproj::Project.open("#{DOSSIER}/ios/App/App.xcodeproj")
app = p.targets.find { |t| t.name == "App" }
ent = Xcodeproj::Plist.read_from_path("#{DOSSIER}/ios/App/App/App.entitlements")
info = Xcodeproj::Plist.read_from_path("#{DOSSIER}/ios/App/App/Info.plist")
raise "voip manque" if k["PLUGIONS"] && !info["UIBackgroundModes"].include?("voip")
conf = app.build_configurations.map { |c| c.build_settings["SWIFT_ACTIVE_COMPILATION_CONDITIONS"].to_s.split(" ").grep(/PLOXI0N/).sort }
raise "Debug et Release diffèrent : #{conf}" if conf.uniq.size != 1
m = p.targets.find { |t| t.name == "PloxionMontre" }
w = app.copy_files_build_phases.find { |ph| ph.name == "Embed Watch Content" }
montre = m && w && [m.build_configurations.first.build_settings["SDKROOT"], m.build_configurations.first.build_settings["PRODUCT_BUNDLE_IDENTIFIER"], w.dst_path, w.files.first&.file_ref&.path, m.source_build_phase.files.size, m.resources_build_phase.files.size]
embarquees = app.copy_files_build_phases.flat_map { |ph| ph.files.map { |x| x.file_ref&.path } }.compact.map { |x| File.basename(x, ".appex") }.sort
puts JSON.generate({ montre: montre, conditions: conf.first, extensions: (p.targets.map(&:name) - ["App"]).sort, embarquees: embarquees, dependances: app.dependencies.map { |d| d.target&.name }.sort_by(&:to_s), dehors: dehors, resignes: resignes, vlc: app.package_product_dependencies.any? { |d| d.product_name == "VLCKitSPM" },
                     souples: ent.keys.grep(/carplay|group-session|journal/), scene: !info.dig("UIApplicationSceneManifest", "UISceneConfigurations", "CPTemplateApplicationSceneSessionRoleApplication").nil?, avertis: UI::DITS.grep(/⚠/).map { |x| x[0, 110] } })

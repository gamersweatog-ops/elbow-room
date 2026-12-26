import SwiftUI

@main
struct ScreenTimeMusicDemoApp: App {
    var body: some Scene {
        WindowGroup {
            DemoGateView()
                .preferredColorScheme(.dark)
        }
    }
}

struct DemoGateView: View {
    @AppStorage("demoProfileName") private var profileName = ""
    @State private var enteredNumber = ""
    @State private var showError = false
    @State private var unlocked = false

    private let green = Color(red: 0.12, green: 0.78, blue: 0.38)

    var body: some View {
        Group {
            if unlocked {
                MusicHomeView(profileName: profileName)
            } else {
                gateContent
            }
        }
    }

    private var gateContent: some View {
        ZStack {
            Color(red: 0.035, green: 0.045, blue: 0.04).ignoresSafeArea()
            VStack(spacing: 22) {
                Spacer()
                Image(systemName: "music.note")
                    .font(.system(size: 42, weight: .bold))
                    .foregroundStyle(green)
                Text("Music Demo")
                    .font(.largeTitle.bold())
                Text("CLASSROOM SIMULATION")
                    .font(.caption.weight(.heavy))
                    .tracking(2)
                    .foregroundStyle(green)
                Text("Enter any 4–6 digit demo number to continue. This is not Apple's Screen Time and does not check or collect a real passcode.")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.72))
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 24)

                Text(enteredNumber.isEmpty ? "— — — —" : enteredNumber.map { _ in "●" }.joined(separator: " "))
                    .font(.title2.monospaced())
                    .tracking(5)
                    .padding(.vertical, 12)

                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 14), count: 3), spacing: 14) {
                    ForEach(1...9, id: \.self) { number in
                        numberButton("\(number)")
                    }
                    numberButton("⌫") { if !enteredNumber.isEmpty { enteredNumber.removeLast() } }
                    numberButton("0")
                    numberButton("✓") { continueToDemo() }
                }
                .padding(.horizontal, 34)

                if showError {
                    Text("Enter 4–6 digits to open the demo.")
                        .font(.footnote)
                        .foregroundStyle(.orange)
                }
                Spacer()
                Text("No real Screen Time data is accessed.")
                    .font(.caption2)
                    .foregroundStyle(.white.opacity(0.45))
                    .padding(.bottom, 10)
            }
            .padding()
        }
    }

    private func numberButton(_ title: String, action: (() -> Void)? = nil) -> some View {
        Button {
            if let action {
                action()
            } else if enteredNumber.count < 6 {
                enteredNumber.append(title)
            }
        } label: {
            Text(title)
                .font(.title2.weight(.semibold))
                .frame(maxWidth: .infinity)
                .frame(height: 58)
                .background(Color.white.opacity(0.09))
                .clipShape(Circle())
                .foregroundStyle(title == "✓" ? green : .white)
        }
        .buttonStyle(.plain)
    }

    private func continueToDemo() {
        guard (4...6).contains(enteredNumber.count) else {
            showError = true
            return
        }
        profileName = enteredNumber
        unlocked = true
    }
}

struct MusicHomeView: View {
    let profileName: String
    @State private var selectedTab = 0
    @State private var isPlaying = false
    @State private var selectedTrack = "Midnight Drive"

    private let green = Color(red: 0.12, green: 0.78, blue: 0.38)
    private let tracks = [
        ("Midnight Drive", "The Night Owls", "moon.stars.fill"),
        ("Golden Hour", "Sunday Arcade", "sun.max.fill"),
        ("Slow Motion", "Coastline", "water.waves"),
        ("Afterglow", "Paper Planes", "sparkles")
    ]

    var body: some View {
        TabView(selection: $selectedTab) {
            home.tabItem { Label("Home", systemImage: "house.fill") }.tag(0)
            search.tabItem { Label("Search", systemImage: "magnifyingglass") }.tag(1)
            library.tabItem { Label("Your Library", systemImage: "books.vertical") }.tag(2)
        }
        .tint(green)
        .safeAreaInset(edge: .bottom) {
            if selectedTab != 99 { playerBar }
        }
        .background(Color(red: 0.035, green: 0.045, blue: 0.04))
    }

    private var home: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 22) {
                    HStack {
                        VStack(alignment: .leading, spacing: 4) {
                            Text("Good evening")
                                .font(.title.bold())
                            Text("CLASSROOM MUSIC SIMULATION")
                                .font(.caption2.weight(.heavy))
                                .tracking(1.3)
                                .foregroundStyle(green)
                        }
                        Spacer()
                        profileCircle
                    }

                    Text("Made for your day")
                        .font(.title2.bold())
                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                        quickTile("Daily Mix", icon: "waveform", color: .purple)
                        quickTile("Focus Flow", icon: "brain.head.profile", color: .blue)
                        quickTile("Good Vibes", icon: "sun.max.fill", color: .orange)
                        quickTile("Chill Hits", icon: "cloud.fill", color: .teal)
                    }

                    Text("Recently played").font(.title2.bold())
                    ForEach(tracks, id: \.0) { track in
                        trackRow(track)
                    }
                    Text("This is a fictional music interface. No Spotify account is connected.")
                        .font(.caption)
                        .foregroundStyle(.white.opacity(0.5))
                        .padding(.top, 8)
                }
                .padding()
            }
            .background(Color(red: 0.035, green: 0.045, blue: 0.04))
            .toolbar(.hidden, for: .navigationBar)
        }
    }

    private var search: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    Text("Search").font(.largeTitle.bold())
                    Text("Find something to play")
                        .foregroundStyle(.white.opacity(0.7))
                    HStack {
                        Image(systemName: "magnifyingglass")
                        Text("What do you want to play?")
                            .foregroundStyle(.black.opacity(0.6))
                    }
                    .padding()
                    .background(.white)
                    .foregroundStyle(.black)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                    Text("Browse all").font(.title2.bold())
                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                        browseTile("Pop", .pink)
                        browseTile("Hip-Hop", .orange)
                        browseTile("Focus", .blue)
                        browseTile("Rock", .red)
                        browseTile("Chill", .teal)
                        browseTile("Throwbacks", .purple)
                    }
                }
                .padding()
            }
            .background(Color(red: 0.035, green: 0.045, blue: 0.04))
            .toolbar(.hidden, for: .navigationBar)
        }
    }

    private var library: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: 18) {
                HStack {
                    Text("Your Library").font(.largeTitle.bold())
                    Spacer()
                    profileCircle
                }
                Text("Playlists").font(.title2.bold())
                trackRow(("Liked Songs", "Your saved favorites", "heart.fill"))
                trackRow(("Classroom Mix", "A demo playlist", "music.note.list"))
                Spacer()
                Text("Profile label saved on this device: \(profileName)")
                    .font(.caption)
                    .foregroundStyle(.white.opacity(0.55))
            }
            .padding()
            .background(Color(red: 0.035, green: 0.045, blue: 0.04))
            .toolbar(.hidden, for: .navigationBar)
        }
    }

    private var playerBar: some View {
        HStack(spacing: 12) {
            Image(systemName: "waveform")
                .font(.title2)
                .frame(width: 42, height: 42)
                .background(Color.purple.gradient)
                .clipShape(RoundedRectangle(cornerRadius: 6))
            VStack(alignment: .leading, spacing: 3) {
                Text(selectedTrack).font(.subheadline.weight(.semibold))
                Text("Demo artist").font(.caption).foregroundStyle(.white.opacity(0.65))
            }
            Spacer()
            Button { isPlaying.toggle() } label: {
                Image(systemName: isPlaying ? "pause.fill" : "play.fill")
                    .font(.title2)
                    .foregroundStyle(.white)
            }
            Button { selectedTrack = tracks.randomElement()?.0 ?? "Midnight Drive" } label: {
                Image(systemName: "forward.end.fill").font(.title2)
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 10)
        .background(Color(red: 0.13, green: 0.15, blue: 0.14))
    }

    private var profileCircle: some View {
        Text(String(profileName.suffix(1)))
            .font(.headline)
            .frame(width: 38, height: 38)
            .background(Color.purple)
            .clipShape(Circle())
            .accessibilityLabel("Demo profile")
    }

    private func quickTile(_ title: String, icon: String, color: Color) -> some View {
        HStack(spacing: 10) {
            Image(systemName: icon)
                .frame(width: 52, height: 52)
                .background(color.gradient)
            Text(title).font(.caption.weight(.semibold)).lineLimit(2)
            Spacer(minLength: 0)
        }
        .background(.white.opacity(0.10))
        .clipShape(RoundedRectangle(cornerRadius: 5))
    }

    private func browseTile(_ title: String, _ color: Color) -> some View {
        Text(title)
            .font(.title3.bold())
            .frame(maxWidth: .infinity, minHeight: 92, alignment: .topLeading)
            .padding(12)
            .background(color.gradient)
            .clipShape(RoundedRectangle(cornerRadius: 8))
    }

    private func trackRow(_ track: (String, String, String)) -> some View {
        Button {
            selectedTrack = track.0
            isPlaying = true
        } label: {
            HStack(spacing: 12) {
                Image(systemName: track.2)
                    .font(.title2)
                    .frame(width: 54, height: 54)
                    .background(Color.white.opacity(0.12))
                    .clipShape(RoundedRectangle(cornerRadius: 6))
                VStack(alignment: .leading, spacing: 4) {
                    Text(track.0).font(.subheadline.weight(.semibold)).foregroundStyle(.white)
                    Text(track.1).font(.caption).foregroundStyle(.white.opacity(0.6))
                }
                Spacer()
                Image(systemName: "ellipsis").foregroundStyle(.white.opacity(0.7))
            }
        }
        .buttonStyle(.plain)
    }
}

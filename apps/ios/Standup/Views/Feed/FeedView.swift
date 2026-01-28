import SwiftUI

struct FeedView: View {
    @State private var stories: [Story] = []
    @State private var isLoading = false
    @State private var error: String?
    @State private var cursor: String?
    @State private var hasMore = true

    var body: some View {
        NavigationStack {
            Group {
                if isLoading && stories.isEmpty {
                    ProgressView("Loading stories...")
                } else if let error = error, stories.isEmpty {
                    VStack(spacing: 16) {
                        Image(systemName: "exclamationmark.triangle")
                            .font(.largeTitle)
                            .foregroundStyle(.secondary)
                        Text(error)
                            .foregroundStyle(.secondary)
                        Button("Retry") {
                            Task { await loadFeed() }
                        }
                    }
                } else if stories.isEmpty {
                    ContentUnavailableView(
                        "No Stories",
                        systemImage: "newspaper",
                        description: Text("Pull to refresh")
                    )
                } else {
                    List {
                        ForEach(stories) { story in
                            NavigationLink(destination: StoryDetailView(storyId: story.id)) {
                                StoryCardView(story: story)
                            }
                        }

                        if hasMore {
                            ProgressView()
                                .frame(maxWidth: .infinity)
                                .onAppear {
                                    Task { await loadMore() }
                                }
                        }
                    }
                    .listStyle(.plain)
                    .refreshable {
                        await loadFeed()
                    }
                }
            }
            .navigationTitle("Standup")
        }
        .task {
            await loadFeed()
        }
    }

    private func loadFeed() async {
        isLoading = true
        error = nil

        do {
            let response = try await APIClient.shared.fetchFeed()
            stories = response.data
            cursor = response.cursor
            hasMore = response.hasMore
        } catch {
            self.error = "Failed to load: \(error.localizedDescription)"
        }

        isLoading = false
    }

    private func loadMore() async {
        guard !isLoading, hasMore, let cursor = cursor else { return }
        isLoading = true

        do {
            let response = try await APIClient.shared.fetchFeed(cursor: cursor)
            stories.append(contentsOf: response.data)
            self.cursor = response.cursor
            hasMore = response.hasMore
        } catch {
            // Silently fail for pagination
        }

        isLoading = false
    }
}

#Preview {
    FeedView()
}

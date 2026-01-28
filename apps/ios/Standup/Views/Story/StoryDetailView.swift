import SwiftUI

struct StoryDetailView: View {
    let storyId: String

    @State private var story: Story?
    @State private var isLoading = true
    @State private var error: String?

    var body: some View {
        ScrollView {
            if isLoading {
                ProgressView()
                    .padding(.top, 100)
            } else if let error = error {
                VStack(spacing: 16) {
                    Image(systemName: "exclamationmark.triangle")
                        .font(.largeTitle)
                    Text(error)
                        .foregroundStyle(.secondary)
                }
                .padding(.top, 100)
            } else if let story = story {
                VStack(alignment: .leading, spacing: 20) {
                    // Header
                    VStack(alignment: .leading, spacing: 12) {
                        Text(story.canonicalHeadline)
                            .font(.title2)
                            .fontWeight(.bold)

                        HStack {
                            ConfidenceBadge(confidence: story.confidence)
                            Spacer()
                            Text(story.relativeTime)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }

                    Divider()

                    // What happened
                    if !story.whatHappened.isEmpty {
                        VStack(alignment: .leading, spacing: 8) {
                            Label("What Happened", systemImage: "info.circle")
                                .font(.headline)
                            Text(story.whatHappened)
                                .foregroundStyle(.secondary)
                        }
                    }

                    // Implications
                    if !story.directImplications.isEmpty {
                        VStack(alignment: .leading, spacing: 8) {
                            Label("Implications", systemImage: "arrow.right.circle")
                                .font(.headline)
                            ForEach(story.directImplications, id: \.self) { implication in
                                HStack(alignment: .top) {
                                    Text("•")
                                    Text(implication)
                                }
                                .foregroundStyle(.secondary)
                            }
                        }
                    }

                    // Open questions
                    if let questions = story.openQuestions, !questions.isEmpty {
                        VStack(alignment: .leading, spacing: 8) {
                            Label("Open Questions", systemImage: "questionmark.circle")
                                .font(.headline)
                            ForEach(questions, id: \.self) { question in
                                HStack(alignment: .top) {
                                    Text("•")
                                    Text(question)
                                }
                                .foregroundStyle(.secondary)
                            }
                        }
                    }

                    // Tags
                    if !story.tags.isEmpty {
                        FlowLayout(spacing: 8) {
                            ForEach(story.tags, id: \.self) { tag in
                                Text(tag)
                                    .font(.caption)
                                    .padding(.horizontal, 10)
                                    .padding(.vertical, 6)
                                    .background(Color.secondary.opacity(0.15))
                                    .clipShape(Capsule())
                            }
                        }
                    }

                    Divider()

                    // Articles
                    if let articles = story.articles, !articles.isEmpty {
                        VStack(alignment: .leading, spacing: 12) {
                            Label("\(articles.count) Sources", systemImage: "newspaper")
                                .font(.headline)

                            ForEach(articles) { article in
                                ArticleRowView(article: article)
                            }
                        }
                    }
                }
                .padding()
            }
        }
        .navigationBarTitleDisplayMode(.inline)
        .task {
            await loadStory()
        }
    }

    private func loadStory() async {
        isLoading = true
        error = nil

        do {
            story = try await APIClient.shared.fetchStory(id: storyId)
        } catch {
            self.error = "Failed to load story"
        }

        isLoading = false
    }
}

struct ConfidenceBadge: View {
    let confidence: String

    var body: some View {
        Text(confidence.capitalized)
            .font(.caption)
            .fontWeight(.medium)
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
            .background(backgroundColor)
            .foregroundStyle(foregroundColor)
            .clipShape(Capsule())
    }

    private var backgroundColor: Color {
        switch confidence {
        case "high": return .green.opacity(0.2)
        case "medium": return .orange.opacity(0.2)
        default: return .gray.opacity(0.2)
        }
    }

    private var foregroundColor: Color {
        switch confidence {
        case "high": return .green
        case "medium": return .orange
        default: return .gray
        }
    }
}

struct ArticleRowView: View {
    let article: Article

    var body: some View {
        Link(destination: URL(string: article.url) ?? URL(string: "https://example.com")!) {
            VStack(alignment: .leading, spacing: 4) {
                Text(article.title)
                    .font(.subheadline)
                    .lineLimit(2)
                    .foregroundStyle(.primary)

                if let publisher = article.publisher {
                    Text(publisher)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }
            .padding(.vertical, 4)
        }
    }
}

// Simple flow layout for tags
struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let result = FlowResult(in: proposal.width ?? 0, subviews: subviews, spacing: spacing)
        return CGSize(width: proposal.width ?? 0, height: result.height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let result = FlowResult(in: bounds.width, subviews: subviews, spacing: spacing)
        for (index, subview) in subviews.enumerated() {
            subview.place(at: CGPoint(x: bounds.minX + result.positions[index].x,
                                       y: bounds.minY + result.positions[index].y),
                         proposal: .unspecified)
        }
    }

    struct FlowResult {
        var positions: [CGPoint] = []
        var height: CGFloat = 0

        init(in width: CGFloat, subviews: Subviews, spacing: CGFloat) {
            var x: CGFloat = 0
            var y: CGFloat = 0
            var rowHeight: CGFloat = 0

            for subview in subviews {
                let size = subview.sizeThatFits(.unspecified)
                if x + size.width > width && x > 0 {
                    x = 0
                    y += rowHeight + spacing
                    rowHeight = 0
                }
                positions.append(CGPoint(x: x, y: y))
                rowHeight = max(rowHeight, size.height)
                x += size.width + spacing
            }
            height = y + rowHeight
        }
    }
}

#Preview {
    NavigationStack {
        StoryDetailView(storyId: "test")
    }
}

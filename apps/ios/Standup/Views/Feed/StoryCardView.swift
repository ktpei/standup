import SwiftUI

struct StoryCardView: View {
    let story: Story

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            // Headline
            Text(story.canonicalHeadline)
                .font(.headline)
                .lineLimit(2)

            // What happened
            if !story.whatHappened.isEmpty {
                Text(story.whatHappened)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }

            // Tags
            if !story.tags.isEmpty {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 6) {
                        ForEach(story.tags.prefix(4), id: \.self) { tag in
                            Text(tag)
                                .font(.caption)
                                .padding(.horizontal, 8)
                                .padding(.vertical, 4)
                                .background(Color.secondary.opacity(0.15))
                                .clipShape(Capsule())
                        }
                    }
                }
            }

            // Meta row
            HStack {
                Label("\(story.articleCount)", systemImage: "doc.text")
                    .font(.caption)
                    .foregroundStyle(.secondary)

                Spacer()

                Text(story.relativeTime)
                    .font(.caption)
                    .foregroundStyle(.secondary)

                // Importance indicator
                Circle()
                    .fill(importanceColor)
                    .frame(width: 8, height: 8)
            }
        }
        .padding(.vertical, 4)
    }

    private var importanceColor: Color {
        switch story.globalImportanceScore {
        case 0.7...: return .red
        case 0.5..<0.7: return .orange
        default: return .gray
        }
    }
}

#Preview {
    StoryCardView(story: Story(
        id: "1",
        canonicalHeadline: "Major Tech Company Announces New Product Launch",
        whatHappened: "The company revealed plans for a new device at their annual conference.",
        directImplications: ["Stock may be affected", "Competitors will respond"],
        tags: ["tech", "business", "product"],
        confidence: "high",
        articleCount: 15,
        globalImportanceScore: 0.75,
        firstArticleAt: "2024-01-15T10:00:00Z",
        lastArticleAt: "2024-01-15T14:30:00Z",
        updatedAt: "2024-01-15T14:30:00Z"
    ))
    .padding()
}

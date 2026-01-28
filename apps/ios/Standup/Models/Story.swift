import Foundation

struct Story: Codable, Identifiable {
    let id: String
    let canonicalHeadline: String
    let whatHappened: String
    let directImplications: [String]
    let tags: [String]
    let confidence: String
    let articleCount: Int
    let globalImportanceScore: Double
    let firstArticleAt: String
    let lastArticleAt: String
    let updatedAt: String

    // Detail-only fields
    var openQuestions: [String]?
    var confidenceRationale: String?
    var articles: [Article]?

    enum CodingKeys: String, CodingKey {
        case id
        case canonicalHeadline = "canonical_headline"
        case whatHappened = "what_happened"
        case directImplications = "direct_implications"
        case tags
        case confidence
        case articleCount = "article_count"
        case globalImportanceScore = "global_importance_score"
        case firstArticleAt = "first_article_at"
        case lastArticleAt = "last_article_at"
        case updatedAt = "updated_at"
        case openQuestions = "open_questions"
        case confidenceRationale = "confidence_rationale"
        case articles
    }

    var relativeTime: String {
        guard let date = ISO8601DateFormatter().date(from: lastArticleAt) else {
            return ""
        }
        let formatter = RelativeDateTimeFormatter()
        formatter.unitsStyle = .abbreviated
        return formatter.localizedString(for: date, relativeTo: Date())
    }
}

struct Article: Codable, Identifiable {
    let id: String
    let title: String
    let url: String
    let publisher: String?
    let publishedAt: String?

    enum CodingKeys: String, CodingKey {
        case id, title, url, publisher
        case publishedAt = "published_at"
    }
}

struct FeedResponse: Codable {
    let data: [Story]
    let cursor: String?
    let hasMore: Bool

    enum CodingKeys: String, CodingKey {
        case data, cursor
        case hasMore = "has_more"
    }
}

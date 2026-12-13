import type { CommentNode } from "@/lib/comment-tree";
import { canReplyAtDepth } from "@/lib/domain";
import { fmtDate } from "@/lib/format";
import type { CommentRow, MentionableUser } from "@/server/comment-queries";
import { CommentBody } from "./comment-body";
import { Avatar } from "@/components/ui/avatar";
import { CommentControls } from "./comment-controls";

/**
 * One comment card — controls, markdown body, replies nested by depth —
 * rendered at its root's slot in the record's Activity stream. Comments are
 * public: anyone who can see the record can read and write them.
 */
export function Comment({
  node,
  useCaseId,
  people,
  currentUserId,
  isAdmin,
}: {
  node: CommentNode<CommentRow>;
  useCaseId: string;
  people: MentionableUser[];
  currentUserId: string;
  isAdmin: boolean;
}) {
  const c = node.comment;
  const mine = c.authorId === currentUserId;
  const mentioned = people.filter((p) => c.mentionedUserIds.includes(p.id));

  return (
    <li
      id={`comment-${c.id}`}
      className="scroll-mt-24 rounded-lg target:bg-accent-wash target:ring-8 target:ring-accent-wash"
    >
      {node.removed ? (
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed border-hairline-strong"
          />
          <p className="text-sm italic text-ink-faint">Comment removed</p>
        </div>
      ) : (
        <div className="flex gap-3">
          <Avatar name={c.authorName ?? "Someone"} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-ink-faint">
              <span className="font-medium text-ink">
                {c.authorName ?? "Someone"}
              </span>{" "}
              · {fmtDate(c.createdAt)}
              {c.editedAt && " · edited"}
            </p>
            <CommentControls
              commentId={c.id}
              useCaseId={useCaseId}
              body={c.body}
              mentioned={mentioned}
              canEdit={mine}
              canDelete={mine || isAdmin}
              canReply={canReplyAtDepth(c.depth)}
              people={people}
            >
              <CommentBody body={c.body} mentions={mentioned} />
            </CommentControls>
          </div>
        </div>
      )}

      {node.children.length > 0 && (
        <ol className="ml-4 mt-4 space-y-5 border-l border-hairline pl-4">
          {node.children.map((child) => (
            <Comment
              key={child.comment.id}
              node={child}
              useCaseId={useCaseId}
              people={people}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
            />
          ))}
        </ol>
      )}
    </li>
  );
}

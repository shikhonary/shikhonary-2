"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Switch } from "@workspace/ui/components/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { ShieldCheck, Sparkles, Loader2 } from "lucide-react"

interface CreateOnlineExamDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateOnlineExamDialog({
  open,
  onOpenChange,
}: CreateOnlineExamDialogProps) {
  const queryClient = useQueryClient()

  const { data: eligiblePapers = [], isLoading: loadingPapers } = useQuery({
    ...trpc.onlineExam.eligibleMcqPapers.queryOptions(),
    enabled: open,
  })

  const [questionPaperId, setQuestionPaperId] = useState("")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [durationMinutes, setDurationMinutes] = useState(30)
  const [passMarks, setPassMarks] = useState(0)
  const [passcode, setPasscode] = useState("")
  const [negativeMarking, setNegativeMarking] = useState(false)
  const [negativeMarkPerWrong, setNegativeMarkPerWrong] = useState(0.25)
  const [shuffleQuestions, setShuffleQuestions] = useState(true)
  const [shuffleOptions, setShuffleOptions] = useState(true)
  const [requireFullscreen, setRequireFullscreen] = useState(true)
  const [maxTabSwitches, setMaxTabSwitches] = useState(3)
  const [autoSubmitOnViolation, setAutoSubmitOnViolation] = useState(true)
  const [disableCopyPaste, setDisableCopyPaste] = useState(true)
  const [showResultImmediately, setShowResultImmediately] = useState(true)
  const [showCorrectAnswers, setShowCorrectAnswers] = useState(false)
  const [publishImmediately, setPublishImmediately] = useState(true)

  const createMutation = useMutation(
    trpc.onlineExam.create.mutationOptions({
      onSuccess: () => {
        toast.success("Online exam created successfully!")
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
        onOpenChange(false)
        setTitle("")
        setDescription("")
        setQuestionPaperId("")
        setPasscode("")
      },
      onError: (err) => {
        toast.error(err.message || "Failed to create online exam")
      },
    }),
  )

  const handlePaperSelect = (id: string) => {
    setQuestionPaperId(id)
    const found = eligiblePapers.find((p) => p.id === id)
    if (found && !title) {
      setTitle(found.title)
      if (found.timeInMinutes > 0) {
        setDurationMinutes(found.timeInMinutes)
      }
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!questionPaperId) {
      toast.error("Please select an MCQ-only Question Paper")
      return
    }
    if (!title.trim()) {
      toast.error("Please enter an exam title")
      return
    }

    createMutation.mutate({
      title: title.trim(),
      description: description.trim() || undefined,
      questionPaperId,
      durationMinutes,
      passMarks,
      passcode: passcode.trim() || null,
      negativeMarking,
      negativeMarkPerWrong,
      shuffleQuestions,
      shuffleOptions,
      requireFullscreen,
      maxTabSwitches,
      autoSubmitOnViolation,
      disableCopyPaste,
      showResultImmediately,
      showCorrectAnswers,
      publishImmediately,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Create Online MCQ Exam
          </DialogTitle>
          <DialogDescription>
            Select an MCQ-only Question Paper and configure timing, scoring, and
            anti-cheating protections.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Paper Selection */}
          <div className="space-y-2">
            <Label>MCQ Question Paper *</Label>
            <Select value={questionPaperId} onValueChange={handlePaperSelect}>
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    loadingPapers
                      ? "Loading MCQ papers..."
                      : "Select an MCQ-only Question Paper"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {eligiblePapers.length === 0 ? (
                  <div className="p-3 text-sm text-muted-foreground">
                    No MCQ-only Question Papers found. Create a Question Paper
                    containing only MCQs first.
                  </div>
                ) : (
                  eligiblePapers.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.title} ({p.className} • {p.mcqCount} MCQs • {p.totalMarks} Marks)
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="exam-title">Exam Title *</Label>
              <Input
                id="exam-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Physics Chapter 3 Live MCQ"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="exam-passcode">Access Passcode (Optional)</Label>
              <Input
                id="exam-passcode"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Leave blank for open link"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="exam-duration">Duration (Minutes)</Label>
              <Input
                id="exam-duration"
                type="number"
                min={1}
                max={360}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 30)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="exam-pass-marks">Pass Marks</Label>
              <Input
                id="exam-pass-marks"
                type="number"
                min={0}
                step="0.5"
                value={passMarks}
                onChange={(e) => setPassMarks(Number(e.target.value) || 0)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="exam-neg-mark">Negative / Wrong</Label>
              <Input
                id="exam-neg-mark"
                type="number"
                min={0}
                max={10}
                step="0.25"
                disabled={!negativeMarking}
                value={negativeMarkPerWrong}
                onChange={(e) => setNegativeMarkPerWrong(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          {/* Anti-Cheating & Delivery Controls */}
          <div className="rounded-lg border p-4 space-y-4 bg-muted/30">
            <div className="flex items-center gap-2 font-medium text-sm">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Anti-Cheating &amp; Exam Security
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center justify-between rounded-md border bg-background p-2.5">
                <span>Shuffle Questions</span>
                <Switch
                  checked={shuffleQuestions}
                  onCheckedChange={setShuffleQuestions}
                />
              </div>

              <div className="flex items-center justify-between rounded-md border bg-background p-2.5">
                <span>Shuffle Options (A/B/C/D)</span>
                <Switch
                  checked={shuffleOptions}
                  onCheckedChange={setShuffleOptions}
                />
              </div>

              <div className="flex items-center justify-between rounded-md border bg-background p-2.5">
                <span>Require Fullscreen</span>
                <Switch
                  checked={requireFullscreen}
                  onCheckedChange={setRequireFullscreen}
                />
              </div>

              <div className="flex items-center justify-between rounded-md border bg-background p-2.5">
                <span>Block Copy / Paste / Right-Click</span>
                <Switch
                  checked={disableCopyPaste}
                  onCheckedChange={setDisableCopyPaste}
                />
              </div>

              <div className="flex items-center justify-between rounded-md border bg-background p-2.5">
                <span>Auto-Submit on Violation Limit</span>
                <Switch
                  checked={autoSubmitOnViolation}
                  onCheckedChange={setAutoSubmitOnViolation}
                />
              </div>

              <div className="flex items-center justify-between rounded-md border bg-background p-2.5">
                <span>Max Tab Switches</span>
                <Input
                  type="number"
                  min={0}
                  max={20}
                  className="w-16 h-8 text-center"
                  value={maxTabSwitches}
                  onChange={(e) => setMaxTabSwitches(Number(e.target.value) || 0)}
                />
              </div>
            </div>
          </div>

          {/* Scoring & Visibility */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center justify-between rounded-md border p-2.5">
              <span>Enable Negative Marking</span>
              <Switch
                checked={negativeMarking}
                onCheckedChange={setNegativeMarking}
              />
            </div>

            <div className="flex items-center justify-between rounded-md border p-2.5">
              <span>Show Score Immediately</span>
              <Switch
                checked={showResultImmediately}
                onCheckedChange={setShowResultImmediately}
              />
            </div>

            <div className="flex items-center justify-between rounded-md border p-2.5">
              <span>Show Correct Answers After</span>
              <Switch
                checked={showCorrectAnswers}
                onCheckedChange={setShowCorrectAnswers}
              />
            </div>

            <div className="flex items-center justify-between rounded-md border p-2.5">
              <span>Publish Live Immediately</span>
              <Switch
                checked={publishImmediately}
                onCheckedChange={setPublishImmediately}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create Exam
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

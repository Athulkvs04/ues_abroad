export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";



// PATCH /api/admin/courses/[id] - Update a course
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { title, universityId, degreeLevel, durationMonths, tuitionFee, overview } = body;

    const updateData: Prisma.CourseUpdateInput = {};
    if (title) updateData.title = title;
    if (universityId) updateData.university = { connect: { id: universityId } };
    if (degreeLevel) updateData.degreeLevel = degreeLevel;
    if (overview !== undefined) updateData.overview = overview;
    if (typeof durationMonths === "number" && !Number.isNaN(durationMonths)) {
      updateData.durationMonths = durationMonths;
    }
    if (typeof tuitionFee === "number" && !Number.isNaN(tuitionFee)) {
      updateData.tuitionFee = tuitionFee;
    }

    const updated = await prisma.course.update({
      where: { id },
      data: updateData,
      include: {
        university: {
          select: {
            id: true,
            name: true,
            country: { select: { name: true, currencySymbol: true } },
          },
        },
      },
    });

    revalidatePath("/universities");
    return NextResponse.json({ success: true, course: updated });
  } catch (error) {
    console.error("Error updating course:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update course" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/courses/[id] - Delete a course
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.course.delete({
      where: { id },
    });

    revalidatePath("/universities");
    return NextResponse.json({ success: true, message: "Course deleted" });
  } catch (error) {
    console.error("Error deleting course:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete course" },
      { status: 500 }
    );
  }
}

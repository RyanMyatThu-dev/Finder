import { NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432'),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'postgres',
  database: process.env.PGDATABASE || 'finder',
  ssl: false,
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'name';
    const term = searchParams.get('term') || '';
    const region = searchParams.get('region');
    const gender = searchParams.get('gender');
    const distinctionCount = searchParams.get('distinctionCount');
    const distinctionSubjects = searchParams.get('distinctionSubjects');
    
    // Pagination parameters
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get('limit') || '15')));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const values: any[] = [];
    let valCounter = 1;

    // 1. Search Mode & Term
    if (type === 'name') {
      if (term) {
        conditions.push(`student_name ILIKE $${valCounter}`);
        values.push(`%${term}%`);
        valCounter++;
      }
    } else if (type === 'seat') {
      if (term) {
        const match = term.match(/^([^\d]+)\s*(\d+)$/);
        if (match) {
          const prefix = match[1].trim();
          const number = match[2].trim();

          conditions.push(`seat_prefix = $${valCounter}`);
          values.push(prefix);
          valCounter++;

          conditions.push(`seat_number = $${valCounter}`);
          values.push(number);
          valCounter++;
        } else {
          conditions.push(`seat_prefix = $${valCounter}`);
          values.push(term);
          valCounter++;
        }
      }
    }

    // 2. Region Filter
    if (region && region !== 'all') {
      conditions.push(`region = $${valCounter}`);
      values.push(region);
      valCounter++;
    }

    // 3. Gender Filter
    if (gender === 'male') {
      conditions.push(`(student_name LIKE 'မောင်%' OR student_name LIKE 'ဦး%')`);
    } else if (gender === 'female') {
      conditions.push(`((student_name LIKE 'မ%' AND student_name NOT LIKE 'မောင်%') OR student_name LIKE 'နန်း%' OR student_name LIKE 'ဒေါ်%')`);
    }

    // 4. Distinction Count Filter (accounting for NULL columns representing 0 distinctions)
    if (distinctionCount && distinctionCount !== 'any') {
      const count = parseInt(distinctionCount);
      if (!isNaN(count)) {
        if (count === 0) {
          conditions.push(`(distinctions IS NULL OR cardinality(distinctions) = 0)`);
        } else {
          conditions.push(`cardinality(distinctions) = $${valCounter}`);
          values.push(count);
          valCounter++;
        }
      }
    }

    // 5. Distinction Subjects Filter
    if (distinctionSubjects) {
      const subjects = distinctionSubjects.split(',').filter(s => s.trim().length > 0);
      if (subjects.length > 0) {
        conditions.push(`distinctions @> $${valCounter}`);
        values.push(subjects);
        valCounter++;
      }
    }

    // Build the query containing COUNT(*) OVER() to fetch total matched count efficiently in one run
    let query = 'SELECT region, seat_prefix, seat_number, student_name, distinctions, COUNT(*) OVER()::int as total_count FROM exam_results';
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    // Add ordering and pagination limits
    query += ` ORDER BY seat_prefix, seat_number LIMIT ${limit} OFFSET ${offset}`;

    const client = await pool.connect();
    try {
      const result = await client.query(query, values);
      const totalCount = result.rows.length > 0 ? result.rows[0].total_count : 0;
      
      // Remove total_count column from returned result records before sending
      const formattedResults = result.rows.map(({ total_count, ...rest }) => rest);

      return NextResponse.json({ 
        success: true, 
        results: formattedResults,
        totalCount: totalCount
      });
    } finally {
      client.release();
    }
  } catch (error: any) {
    console.error('Local fallback API search error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
